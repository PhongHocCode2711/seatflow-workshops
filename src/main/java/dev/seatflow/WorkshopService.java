package dev.seatflow;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WorkshopService {
    private final JdbcTemplate db;

    public WorkshopService(JdbcTemplate db) {
        this.db = db;
    }

    // One statement gives totals and the visitor's position from the same snapshot.
    public List<Workshop> upcoming(UUID visitor) {
        return db.query("""
            SELECT w.*, mine.status,
                   count(*) FILTER (WHERE b.status = 'CONFIRMED') AS confirmed,
                   count(*) FILTER (WHERE b.status = 'WAITLISTED') AS waiting,
                   CASE WHEN mine.status = 'WAITLISTED' THEN
                       count(*) FILTER (WHERE b.status = 'WAITLISTED' AND b.id <= mine.id)
                   END::integer AS position
              FROM workshop w
              LEFT JOIN booking mine ON mine.workshop_id = w.id AND mine.visitor_id = ?
              LEFT JOIN booking b ON b.workshop_id = w.id
             WHERE w.starts_at > statement_timestamp()
             GROUP BY w.id, mine.id
             ORDER BY w.starts_at, w.id
            """, (rs, row) -> new Workshop(
                rs.getLong("id"), rs.getString("artwork"), rs.getString("title"),
                rs.getString("category"), rs.getString("host"), rs.getString("room"),
                rs.getString("description"), rs.getTimestamp("starts_at").toInstant(),
                rs.getInt("minutes"), rs.getInt("capacity"), rs.getInt("confirmed"),
                rs.getInt("waiting"), rs.getString("status"), rs.getObject("position", Integer.class)
            ), visitor);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public List<Workshop> reserve(long id, UUID visitor) {
        lockOpenWorkshop(id);
        // After waiting for the lock, this new statement sees the previous writer's commit.
        db.update("""
            INSERT INTO booking (workshop_id, visitor_id, status)
            SELECT w.id, ?, CASE WHEN (
                SELECT count(*) FROM booking b
                 WHERE b.workshop_id = w.id AND b.status = 'CONFIRMED'
            ) < w.capacity THEN 'CONFIRMED' ELSE 'WAITLISTED' END
            FROM workshop w WHERE w.id = ?
            ON CONFLICT (workshop_id, visitor_id) DO NOTHING
            """, visitor, id);
        return upcoming(visitor);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public List<Workshop> cancel(long id, UUID visitor) {
        lockOpenWorkshop(id);
        var removed = db.queryForList("""
            DELETE FROM booking WHERE workshop_id = ? AND visitor_id = ? RETURNING status
            """, String.class, id, visitor);

        if (removed.contains("CONFIRMED")) {
            db.update("""
                UPDATE booking SET status = 'CONFIRMED' WHERE id = (
                    SELECT id FROM booking WHERE workshop_id = ? AND status = 'WAITLISTED'
                    ORDER BY id LIMIT 1
                )
                """, id);
        }
        return upcoming(visitor);
    }

    private void lockOpenWorkshop(long id) {
        var rows = db.queryForList("SELECT id FROM workshop WHERE id = ? FOR UPDATE", Long.class, id);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Workshop not found");
        }
        // Time can pass while a lock is held by a different transaction.
        if (!Boolean.TRUE.equals(db.queryForObject(
                "SELECT starts_at > statement_timestamp() FROM workshop WHERE id = ?", Boolean.class, id))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Workshop has started");
        }
    }
}
