package dev.seatflow;

import java.time.Instant;

public record Workshop(
        long id, String artwork, String title, String category, String host, String room,
        String description, Instant startsAt, int minutes, int capacity, int confirmed,
        int waiting, String status, Integer position) {
}
