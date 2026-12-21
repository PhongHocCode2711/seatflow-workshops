CREATE TABLE IF NOT EXISTS workshop (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    artwork varchar(32) NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    host text NOT NULL,
    room text NOT NULL,
    description text NOT NULL,
    starts_at timestamptz NOT NULL,
    minutes integer NOT NULL CHECK (minutes BETWEEN 15 AND 480),
    capacity integer NOT NULL CHECK (capacity > 0),
    UNIQUE (artwork, starts_at)
);

CREATE TABLE IF NOT EXISTS booking (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    workshop_id bigint NOT NULL REFERENCES workshop(id) ON DELETE CASCADE,
    visitor_id uuid NOT NULL,
    status varchar(10) NOT NULL CHECK (status IN ('CONFIRMED', 'WAITLISTED')),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (workshop_id, visitor_id)
);

CREATE INDEX IF NOT EXISTS booking_queue ON booking (workshop_id, status, id);
