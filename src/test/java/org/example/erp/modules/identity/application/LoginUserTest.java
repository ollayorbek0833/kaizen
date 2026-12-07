package org.example.erp.modules.identity.application;

import org.example.erp.modules.identity.application.actions.LoginAttempts;
import org.example.erp.modules.identity.application.actions.LoginUser;
import org.example.erp.modules.identity.application.contracts.PasswordHasher;
import org.example.erp.modules.identity.application.contracts.TokenService;
import org.example.erp.modules.identity.application.events.LoginFailed;
import org.example.erp.modules.identity.domain.Role;
import org.example.erp.modules.identity.domain.UserAccount;
import org.example.erp.platform.AuthenticationFailedException;
import org.example.erp.platform.IntegrationEvent;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class LoginUserTest {
    private static final TokenService TOKENS = new TokenService() {
        @Override
        public String issue(String username, int version) {
            return username + ":" + version;
        }

        @Override
        public Optional<TokenClaims> parse(String token) {
            return Optional.empty();
        }
    };

    private final InMemoryUsers users = new InMemoryUsers();
    private final List<IntegrationEvent> published = new CopyOnWriteArrayList<>();
    private final LoginAttempts attempts = new LoginAttempts(Clock.systemUTC());

    LoginUserTest() {
        users.save(UserAccount.restore(5L, "mira", InMemoryUsers.HASHER.hash("right-password"), "Mira", Role.MANAGER, true, 0));
    }

    private LoginUser login(PasswordHasher hasher) {
        return new LoginUser(users, hasher, TOKENS, published::add, attempts);
    }

    @Test
    void aLockedAccountIsRefusedEvenWithTheRightPasswordAndTheAttemptIsRecordedAsLocked() {
        LoginUser login = login(InMemoryUsers.HASHER);
        for (int i = 0; i < LoginAttempts.MAX_FAILURES; i++)
            assertThrows(AuthenticationFailedException.class, () -> login.handle("mira", "guess"));

        AuthenticationFailedException e = assertThrows(AuthenticationFailedException.class, () -> login.handle("mira", "right-password"));

        assertEquals("Invalid username or password", e.getMessage());
        LoginFailed last = assertInstanceOf(LoginFailed.class, published.getLast());
        assertEquals(LoginFailed.LOCKED, last.reason());
    }

    /**
     * Ten wrong passwords sent at the same moment. The password check waits until all of them have reached it (or a
     * second has passed), so every request is in flight before any failure could be counted after the check.
     */
    @Test
    void attemptsMadeAtTheSameMomentGetNoMoreThanFiveGuesses() throws Exception {
        int requests = 2 * LoginAttempts.MAX_FAILURES;
        CountDownLatch allChecking = new CountDownLatch(requests);
        AtomicInteger guesses = new AtomicInteger();
        PasswordHasher slow = new PasswordHasher() {
            @Override
            public String hash(String raw) {
                return InMemoryUsers.HASHER.hash(raw);
            }

            @Override
            public boolean matches(String raw, String hash) {
                guesses.incrementAndGet();
                allChecking.countDown();
                try {
                    allChecking.await(1, TimeUnit.SECONDS);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                return false;
            }
        };
        LoginUser login = login(slow);

        ExecutorService pool = Executors.newFixedThreadPool(requests);
        try {
            CountDownLatch start = new CountDownLatch(1);
            List<Future<AuthenticationFailedException>> results = new ArrayList<>();
            for (int i = 0; i < requests; i++) {
                results.add(pool.submit(() -> {
                    start.await();
                    return assertThrows(AuthenticationFailedException.class, () -> login.handle("mira", "guess"));
                }));
            }
            start.countDown();
            for (Future<AuthenticationFailedException> result : results) result.get(5, TimeUnit.SECONDS);
        } finally {
            pool.shutdownNow();
        }

        assertEquals(LoginAttempts.MAX_FAILURES, guesses.get());
    }
}
