package org.example.erp.modules.identity.application.actions;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Locks an account for a while after several wrong passwords in a row, whether typed at sign-in or when changing the
 * password. Counts are kept in memory, so they are cleared when the application restarts.
 */
public final class LoginAttempts {
    public static final int MAX_FAILURES = 5;
    public static final Duration LOCK_TIME = Duration.ofMinutes(15);

    private record State(int attempts, Instant lockedUntil) {}

    private final Map<String, State> states = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginAttempts(Clock clock) {
        this.clock = clock;
    }

    public boolean isLocked(String username) {
        State state = states.get(username);
        return state != null && lockedAt(state, clock.instant());
    }

    /**
     * Counts an attempt before its password is checked, and returns false when the account is locked. Counting first,
     * in one step, means requests sent at the same moment can't all get past the limit while their passwords are
     * being checked. The attempt that reaches the limit is still allowed; {@link #reset} on success clears the lock.
     */
    public boolean tryAttempt(String username) {
        boolean[] allowed = {false};
        states.compute(username, (name, state) -> {
            Instant now = clock.instant();
            if (state != null && lockedAt(state, now)) return state;
            int attempts = state == null || state.lockedUntil() != null ? 1 : state.attempts() + 1;
            allowed[0] = true;
            return new State(attempts, attempts >= MAX_FAILURES ? now.plus(LOCK_TIME) : null);
        });
        return allowed[0];
    }

    public void reset(String username) {
        states.remove(username);
    }

    private static boolean lockedAt(State state, Instant now) {
        return state.lockedUntil() != null && now.isBefore(state.lockedUntil());
    }
}
