-- Add a new session only when that topic has no future session.
-- RETURNING confines the sample audience to newly created workshops.
WITH catalog(artwork, title, category, host, room, description, days_ahead, start_time, minutes, capacity, audience) AS (
    VALUES
    ('forms', 'Design systems in Figma', 'Design', 'Mai Nguyen', 'Studio A',
     'Build a reusable button, then turn its states into component variants. Bring a laptop with Figma and leave with a small, documented UI kit.',
     1, TIME '09:00', 120, 16, 12),
    ('stack', 'Inside PostgreSQL', 'Development', 'Minh Tran', 'Lab 02',
     'Read a query plan and track down a slow join. You will create an index, measure its effect and compare two ways of handling concurrent writes.',
     2, TIME '14:00', 90, 12, 11),
    ('waves', 'The art of data storytelling', 'Data', 'Linh Pham', 'Studio B',
     'Turn a noisy commuter survey into a clear visual story. Choose a chart, edit the annotations and test your finished slide with a partner.',
     3, TIME '10:00', 120, 18, 18),
    ('sound', 'Make music with code', 'Music', 'An Le', 'Sound Lab',
     'Layer a bass line, a beat and a melody using live code. Bring headphones and a laptop. No music theory or studio equipment required.',
     4, TIME '15:00', 90, 14, 6),
    ('pixels', 'Creative coding with p5.js', 'Development', 'Duy Vo', 'Lab 01',
     'Use loops, randomness and a limited color palette to draw a generative poster. Export a print-ready sketch and share your code with the group.',
     5, TIME '09:30', 120, 20, 14),
    ('letters', 'Typography for interfaces', 'Design', 'Thao Ho', 'Studio A',
     'Bring a screen you want to improve. Refine its type scale, line length and spacing, then check the result on a small phone.',
     6, TIME '13:30', 90, 12, 9)
), added AS (
    INSERT INTO workshop (artwork, title, category, host, room, description, starts_at, minutes, capacity)
    SELECT artwork, title, category, host, room, description,
           (((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + days_ahead) + start_time)
              AT TIME ZONE 'Asia/Ho_Chi_Minh',
           minutes, capacity
    FROM catalog c
    WHERE NOT EXISTS (
        SELECT 1 FROM workshop w WHERE w.artwork = c.artwork AND w.starts_at > now()
    )
    ON CONFLICT (artwork, starts_at) DO NOTHING
    RETURNING id, artwork
)
INSERT INTO booking (workshop_id, visitor_id, status)
SELECT added.id, gen_random_uuid(), 'CONFIRMED'
FROM added JOIN catalog USING (artwork)
CROSS JOIN LATERAL generate_series(1, catalog.audience);
