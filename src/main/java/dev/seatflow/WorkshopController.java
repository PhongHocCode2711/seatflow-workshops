package dev.seatflow;

import java.time.Duration;
import java.util.List;
import java.util.UUID;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/workshops")
public class WorkshopController {
    private static final String COOKIE = "seatflow_visitor";
    private final WorkshopService service;
    private final boolean secure;

    public WorkshopController(WorkshopService service, @Value("${seatflow.cookie-secure}") boolean secure) {
        this.service = service;
        this.secure = secure;
    }

    @GetMapping
    public List<Workshop> list(@CookieValue(name = COOKIE, required = false) String raw,
                               HttpServletResponse response) {
        UUID visitor;
        try {
            visitor = UUID.fromString(raw == null ? "" : raw);
        } catch (IllegalArgumentException invalid) {
            visitor = UUID.randomUUID();
            var cookie = ResponseCookie.from(COOKIE, visitor.toString())
                    .httpOnly(true).sameSite("Strict").secure(secure)
                    .path("/api").maxAge(Duration.ofDays(30)).build();
            response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
        }
        response.setHeader(HttpHeaders.CACHE_CONTROL, CacheControl.noStore().getHeaderValue());
        return service.upcoming(visitor);
    }

    @PutMapping("/{id}/booking")
    public List<Workshop> reserve(@PathVariable long id, @CookieValue(COOKIE) UUID visitor) {
        return service.reserve(id, visitor);
    }

    @DeleteMapping("/{id}/booking")
    public List<Workshop> cancel(@PathVariable long id, @CookieValue(COOKIE) UUID visitor) {
        return service.cancel(id, visitor);
    }
}
