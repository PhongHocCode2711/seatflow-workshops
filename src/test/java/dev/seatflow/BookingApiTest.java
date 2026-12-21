package dev.seatflow;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class BookingApiTest {
    private static final String SCHEMA = "seatflow_test_" + UUID.randomUUID().toString().replace("-", "");
    private static final HttpClient HTTP = HttpClient.newHttpClient();
    private static final JsonMapper JSON = JsonMapper.builder().build();

    @Autowired JdbcTemplate db;
    @Value("${local.server.port}") int port;

    // Use real PostgreSQL constraints and locks, inside a fresh schema on every run.
    private static void sql(String statement) throws SQLException {
        var env = System.getenv();
        try (var connection = DriverManager.getConnection(
                env.getOrDefault("SPRING_DATASOURCE_URL", "jdbc:postgresql://localhost:5432/seatflow"),
                env.getOrDefault("SPRING_DATASOURCE_USERNAME", "seatflow"),
                env.getOrDefault("SPRING_DATASOURCE_PASSWORD", "seatflow-local"));
             var command = connection.createStatement()) {
            command.execute(statement);
        }
    }

    @DynamicPropertySource
    static void isolate(DynamicPropertyRegistry registry) throws SQLException {
        sql("CREATE SCHEMA " + SCHEMA);
        registry.add("spring.datasource.hikari.schema", () -> SCHEMA);
    }

    @AfterAll
    static void cleanUp() throws SQLException {
        sql("DROP SCHEMA " + SCHEMA + " CASCADE");
    }

    private long workshop(int hours) {
        assertThat(db.queryForObject("SELECT current_schema()", String.class)).isEqualTo(SCHEMA);
        return db.queryForObject("""
            INSERT INTO workshop (artwork, title, category, host, room, description, starts_at, minutes, capacity)
            VALUES ('forms', ?, 'Design', 'Test', 'Lab', 'Test',
                    statement_timestamp() + ? * interval '1 hour', 60, 1) RETURNING id
            """, Long.class, UUID.randomUUID().toString(), hours);
    }

    private HttpResponse<String> call(String method, String path, String cookie) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/workshops" + path))
                .method(method, HttpRequest.BodyPublishers.noBody()).timeout(Duration.ofSeconds(15));
        if (cookie != null) request.header("Cookie", cookie);
        return HTTP.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private String visitor() throws Exception {
        var response = call("GET", "", null);
        assertThat(response.statusCode()).isEqualTo(200);
        String cookie = response.headers().firstValue("Set-Cookie").orElseThrow();
        assertThat(cookie).contains("HttpOnly", "SameSite=Strict");
        assertThat(response.headers().firstValue("Cache-Control")).contains("no-store");
        return cookie.split(";")[0];
    }

    private Workshop request(String method, long id, String cookie) throws Exception {
        var response = call(method, method.equals("GET") ? "" : "/" + id + "/booking", cookie);
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return Arrays.stream(JSON.readValue(response.body(), Workshop[].class))
                .filter(item -> item.id() == id).findFirst().orElseThrow();
    }

    @Test
    void twelveVisitorsCompeteForOneSeat() throws Exception {
        long id = workshop(1);
        int competitors = 12;
        var ready = new CountDownLatch(competitors);
        var start = new CountDownLatch(1);
        List<Future<Workshop>> replies = new ArrayList<>();
        try (var workers = Executors.newFixedThreadPool(competitors)) {
            for (int i = 0; i < competitors; i++) {
                String cookie = visitor();
                replies.add(workers.submit(() -> {
                    ready.countDown();
                    if (!start.await(15, TimeUnit.SECONDS)) throw new AssertionError("Missing competitor");
                    return request("PUT", id, cookie);
                }));
            }
            assertThat(ready.await(15, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<Workshop> results = new ArrayList<>();
            for (var reply : replies) results.add(reply.get(20, TimeUnit.SECONDS));
            assertThat(results).filteredOn(w -> w.status().equals("CONFIRMED")).hasSize(1);
            assertThat(results).filteredOn(w -> w.status().equals("WAITLISTED"))
                    .extracting(Workshop::position)
                    .containsExactlyInAnyOrder(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11);
        }
        assertThat(db.queryForObject(
                "SELECT count(*) FROM booking WHERE workshop_id = ? AND status = 'CONFIRMED'",
                Integer.class, id)).isEqualTo(1);
        assertThat(db.queryForObject("SELECT count(*) FROM booking WHERE workshop_id = ?",
                Integer.class, id)).isEqualTo(12);
    }

    @Test
    void cancellationPromotesOnlyTheOldestWaitingVisitor() throws Exception {
        long id = workshop(2);
        String a = visitor(), b = visitor(), c = visitor();
        request("PUT", id, a);
        assertThat(request("PUT", id, b).position()).isEqualTo(1);
        assertThat(request("PUT", id, c).position()).isEqualTo(2);
        request("DELETE", id, a);
        request("DELETE", id, a);
        assertThat(request("GET", id, b).status()).isEqualTo("CONFIRMED");
        assertThat(request("GET", id, c).position()).isEqualTo(1);
    }

    @Test
    void retriesPreserveTheSeatAndQueueOrder() throws Exception {
        long id = workshop(3);
        String a = visitor(), b = visitor(), c = visitor();
        request("PUT", id, a);
        assertThat(request("PUT", id, a).waiting()).isZero();
        request("PUT", id, b);
        request("PUT", id, c);
        assertThat(request("PUT", id, b).position()).isEqualTo(1);
        assertThat(request("GET", id, c).waiting()).isEqualTo(2);
    }

    @Test
    void leavingTheQueueDoesNotDisplaceTheSeatHolder() throws Exception {
        long id = workshop(4);
        String a = visitor(), b = visitor(), c = visitor();
        request("PUT", id, a);
        request("PUT", id, b);
        request("PUT", id, c);
        request("DELETE", id, b);
        assertThat(request("GET", id, a).status()).isEqualTo("CONFIRMED");
        assertThat(request("GET", id, c).position()).isEqualTo(1);
        assertThat(request("PUT", id, b).position()).isEqualTo(2);
    }

    @Test
    void aStrangerCannotCancelOrSeeAnotherVisitorsReservation() throws Exception {
        long id = workshop(5);
        String a = visitor(), b = visitor();
        request("PUT", id, a);
        assertThat(request("GET", id, b).status()).isNull();
        assertThat(request("DELETE", id, b).confirmed()).isEqualTo(1);
        assertThat(request("GET", id, a).status()).isEqualTo("CONFIRMED");
    }

    @Test
    void rejectsMissingCookieUnknownWorkshopAndPastWorkshop() throws Exception {
        String cookie = visitor();
        long past = workshop(-1);
        for (String method : List.of("PUT", "DELETE")) {
            assertThat(call(method, "/1/booking", null).statusCode()).isEqualTo(400);
            assertThat(call(method, "/-1/booking", cookie).statusCode()).isEqualTo(404);
            assertThat(call(method, "/" + past + "/booking", cookie).statusCode()).isEqualTo(409);
        }
        var feed = JSON.readValue(call("GET", "", cookie).body(), Workshop[].class);
        assertThat(feed).extracting(Workshop::id).doesNotContain(past);
    }
}
