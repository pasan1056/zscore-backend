-- Scheduled function to refresh leaderboard (run every 5 minutes)
CREATE OR REPLACE FUNCTION scheduled_leaderboard_refresh()
RETURNS void AS $$
BEGIN
    PERFORM refresh_leaderboard();
END;
$$ LANGUAGE plpgsql;