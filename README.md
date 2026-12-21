# SeatFlow

A workshop booking app built with **Java 21, Spring Boot, PostgreSQL and React**. Two people can see one seat left at the same time. The API confirms one reservation, queues the other and assigns the seat automatically if the first person cancels.

![SeatFlow workshop directory showing search, topics, session times and seat counts](screenshots/discover.png)

## Run locally

Install Docker with Compose, then run these commands from a terminal.

```sh
git clone https://github.com/PhongHocCode2711/seatflow-workshops.git
cd seatflow-workshops
docker compose up --build
```

Open [SeatFlow on localhost](http://127.0.0.1:8080) once Spring Boot starts. The first build downloads Node, Maven and the database image. The app serves the compiled React client and API on the same port. PostgreSQL stays on the Compose network.

- Set `SEATFLOW_PORT` before starting if port 8080 is taken.
- `docker compose down` stops the services and keeps the database volume.
- Startup adds a future session for each topic that has none left. Existing reservations survive restarts. All workshop times use Ho Chi Minh City time (UTC+7).

## Try the last-seat scenario

Use a normal window and a private window to simulate different visitors on a fresh database. Two tabs in the same profile share one identity.

1. In the first window, open **Inside PostgreSQL** and reserve the last seat.
2. In the private window, open the same workshop and join the waitlist. **My bookings** shows position 1.
3. Cancel in the first window. Focus the second window, or wait up to 15 seconds with the tab active. The status changes to **Seat confirmed**.

<table>
  <tr>
    <td width="75%"><img src="screenshots/waitlist.png" alt="Workshop details with a full room and the visitor first in the queue"></td>
    <td width="25%"><img src="screenshots/mobile.png" alt="My bookings on a phone showing a waitlisted workshop"></td>
  </tr>
</table>

## How the last seat stays unique

The [transactional service](src/main/java/dev/seatflow/WorkshopService.java) locks the workshop row with `SELECT ... FOR UPDATE` before changing its bookings. Other writers for that workshop wait. Different workshops can be booked independently.

Under PostgreSQL's `READ COMMITTED` isolation, the next statement sees the previous writer's committed seat count. This matters when a request waited for the lock. A unique constraint on the workshop and visitor handles retries. A cancellation deletes the visitor's row and promotes the waiting entry with the lowest booking ID in the same transaction. Leaving the queue releases no confirmed seat.

Queue order follows successful inserts under the lock. Network arrival order can differ. The capacity rule depends on every writer following this locking protocol. See the [schema](src/main/resources/schema.sql) and [concurrent request test](src/test/java/dev/seatflow/BookingApiTest.java).

### API

Every successful request returns the upcoming workshops, totals and the current visitor's status. A visitor sees their own queue position but no other visitor IDs.

| Method | Path | Effect |
| --- | --- | --- |
| GET | `/api/workshops` | List sessions and establish a browser cookie. |
| PUT | `/api/workshops/{id}/booking` | Reserve a seat or join the waiting list. Repeating the request keeps the existing place. |
| DELETE | `/api/workshops/{id}/booking` | Remove this visitor's reservation or queue entry. Repeating this is safe. |

A missing cookie on a write returns 400, an unknown workshop returns 404 and a started workshop returns 409. The client refreshes on window focus and polls while visible. A slow refresh cannot overwrite a newer booking response.

### Verify automatic promotion from PowerShell

Run this example against a **fresh local instance** with no other visitors booking the sample workshops. It uses two independent cookie sessions. The first request finds the workshop by title because its database ID can differ between installations.

```powershell
$api = 'http://127.0.0.1:8080/api/workshops'
$list = Invoke-RestMethod -Uri $api -SessionVariable visitorA
$workshop = $list | Where-Object { $_.title -eq 'Inside PostgreSQL' }
if (@($workshop).Count -ne 1 -or ($workshop.capacity - $workshop.confirmed) -ne 1) {
    throw 'This check requires one available seat.'
}
$null = Invoke-RestMethod -Uri $api -SessionVariable visitorB
$booking = "$api/$($workshop.id)/booking"

function Show-SeatFlowBooking($feed) {
    $feed | Where-Object { $_.id -eq $workshop.id } |
        Select-Object status, position, confirmed, waiting
}

try {
    Show-SeatFlowBooking (Invoke-RestMethod -Uri $booking -Method Put -WebSession $visitorA)
    Show-SeatFlowBooking (Invoke-RestMethod -Uri $booking -Method Put -WebSession $visitorB)
    $null = Invoke-RestMethod -Uri $booking -Method Delete -WebSession $visitorA
    Show-SeatFlowBooking (Invoke-RestMethod -Uri $api -WebSession $visitorB)
} finally {
    $null = Invoke-RestMethod -Uri $booking -Method Delete -WebSession $visitorB
    $null = Invoke-RestMethod -Uri $booking -Method Delete -WebSession $visitorA
}
```

| Observation | Visitor status | Queue position | Confirmed | Waiting |
| --- | --- | ---: | ---: | ---: |
| A reserves the last seat | CONFIRMED | — | 12 | 0 |
| B requests a seat | WAITLISTED | 1 | 12 | 1 |
| B checks again after A cancels | CONFIRMED | — | 12 | 0 |

B sends only a GET after A cancels. The change to `CONFIRMED` happens inside the [cancellation transaction](src/main/java/dev/seatflow/WorkshopService.java). The final two requests remove both test visitors' bookings. Repeating a cancellation is safe.

## Development and tests

For a native build use JDK 21+, Maven 3.9, Node.js 24 and PostgreSQL 16. Point the app at a dedicated database. The local defaults are database `seatflow` on port 5432, user `seatflow` and password `seatflow-local`. Override these using `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD`. The test role needs permission to create schemas.

```sh
npm --prefix frontend ci
npm --prefix frontend test
npm --prefix frontend run build
mvn clean verify
java -jar target/seatflow-1.0.0.jar
```

During UI development, run `npm --prefix frontend run dev` in a second terminal. Vite proxies API calls to port 8080. Rebuild the frontend before packaging a new JAR.

To run browser tests against a **fresh, local** instance, install Chromium once. These tests use the seeded workshops and change bookings for temporary browser profiles. Use a separate database from any real visitors.

```sh
cd frontend
npm ci
npx playwright install chromium
npm run e2e
```

Set `BASE_URL` for a different port or `CHROME_CHANNEL=chrome` to use installed Chrome. Set `SCREENSHOTS=1` to regenerate the screenshots in this repository.

| Suite | Cases | What it checks |
| --- | ---: | --- |
| [JUnit + real PostgreSQL](src/test/java/dev/seatflow/BookingApiTest.java) | 6 | Concurrent booking, FIFO promotion, retries, cancellation, isolation and invalid requests. |
| [Node test runner](frontend/tests/filters.test.js) | 4 | Search, combined filters, status labels and time zones. |
| [Playwright](frontend/tests/booking.spec.js) | 3 | Search and reset, two profiles competing for a seat and a mobile waitlist flow. |

The concurrency test releases 12 HTTP requests for a one-seat workshop together. It checks for **1 confirmed booking** and **11 distinct waiting positions**, then reads PostgreSQL directly to verify the stored totals. Each test run creates a randomly named schema and removes it after the suite.

## Scope

This is a local portfolio app with fictional workshops. A random, HTTP-only cookie identifies a browser for 30 days. Clearing it loses access to its bookings. The app has no accounts, payments, email delivery or recovery flow. The sample credentials are for local use only. A public deployment would need identity verification, HTTPS, secure cookies, abuse limits and a separate database role for schema changes.

Built with assistance from OpenAI Codex. The illustrations are inline SVG components. [Lucide](https://lucide.dev/) provides the interface icons and [Fontsource](https://fontsource.org/fonts/dm-sans) supplies DM Sans locally.
