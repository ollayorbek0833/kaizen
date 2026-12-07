package org.example.erp.modules.identity.application;

import org.example.erp.modules.identity.application.actions.ChangeOwnPassword;
import org.example.erp.modules.identity.application.actions.LoginAttempts;
import org.example.erp.modules.identity.application.commands.ChangeOwnPasswordCommand;
import org.example.erp.modules.identity.application.contracts.PasswordHasher;
import org.example.erp.modules.identity.application.contracts.TokenService;
import org.example.erp.modules.identity.application.events.PasswordChanged;
import org.example.erp.modules.identity.domain.Role;
import org.example.erp.modules.identity.domain.UserAccount;
import org.example.erp.platform.BusinessRuleException;
import org.example.erp.platform.IntegrationEvent;
import org.example.erp.platform.NotFoundException;
import org.example.erp.platform.TransactionRunner;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.*;

class ChangeOwnPasswordTest {
    private static final PasswordHasher HASHER = InMemoryUsers.HASHER;

    private static final TransactionRunner NO_TX = new TransactionRunner() {
        @Override
        public <T> T run(Supplier<T> work) {
            return work.get();
        }
    };

    /** Encodes the claims in the token itself, so a test can read them back. */
    private static final TokenService TOKENS = new TokenService() {
        @Override
        public String issue(String username, int version) {
            return username + ":" + version;
        }

        @Override
        public Optional<TokenClaims> parse(String token) {
            String[] parts = token.split(":");
            return Optional.of(new TokenClaims(parts[0], Integer.parseInt(parts[1])));
        }
    };

    private final InMemoryUsers users = new InMemoryUsers();
    private final List<IntegrationEvent> published = new ArrayList<>();
    private final LoginAttempts attempts = new LoginAttempts(Clock.systemUTC());
    private final ChangeOwnPassword change = new ChangeOwnPassword(users, HASHER, TOKENS, published::add, NO_TX, attempts);

    ChangeOwnPasswordTest() {
        users.save(UserAccount.restore(5L, "mira", HASHER.hash("old-password"), "Mira", Role.MANAGER, true, 0));
    }

    @Test
    void storesTheNewPasswordHashAndPublishesAnEventWithoutAnyPassword() {
        var result = change.handle(new ChangeOwnPasswordCommand("mira", "old-password", "new-password"));

        assertEquals("mira:1", result.token(), "a token for the new version, so this session goes on");
        assertEquals(1, users.findByUsername("mira").orElseThrow().getTokenVersion());

        assertEquals("hashed:new-password", users.findByUsername("mira").orElseThrow().getPasswordHash());
        assertEquals(1, published.size());
        PasswordChanged event = assertInstanceOf(PasswordChanged.class, published.getFirst());
        assertEquals(5L, event.userId());
        assertEquals("identity.password-changed", event.eventName());
        assertEquals(Map.of("userId", 5L, "username", "mira"), event.payload());
    }

    @Test
    void aWrongCurrentPasswordChangesNothing() {
        BusinessRuleException e = assertThrows(BusinessRuleException.class,
                () -> change.handle(new ChangeOwnPasswordCommand("mira", "guess", "new-password")));

        assertEquals("Current password is incorrect", e.getMessage());
        assertEquals("hashed:old-password", users.findByUsername("mira").orElseThrow().getPasswordHash());
        assertEquals(0, users.findByUsername("mira").orElseThrow().getTokenVersion(), "sessions stay open");
        assertTrue(published.isEmpty());
    }

    @Test
    void theNewPasswordMustDifferFromTheCurrentOne() {
        BusinessRuleException e = assertThrows(BusinessRuleException.class,
                () -> change.handle(new ChangeOwnPasswordCommand("mira", "old-password", "old-password")));

        assertEquals("New password must be different from the current one", e.getMessage());
        assertTrue(published.isEmpty());
    }

    @Test
    void anUnknownUserIsNotFound() {
        assertThrows(NotFoundException.class, () -> change.handle(new ChangeOwnPasswordCommand("ghost", "old-password", "new-password")));
    }

    /** Wrong current passwords count against the same limit as sign-in, so a session can't be used to guess. */
    @Test
    void fiveWrongCurrentPasswordsLockTheAccountHereAndAtSignIn() {
        guessWrong(LoginAttempts.MAX_FAILURES);

        BusinessRuleException e = assertThrows(BusinessRuleException.class,
                () -> change.handle(new ChangeOwnPasswordCommand("mira", "old-password", "new-password")));

        assertEquals("Too many wrong passwords. Try again in 15 minutes.", e.getMessage());
        assertEquals("hashed:old-password", users.findByUsername("mira").orElseThrow().getPasswordHash());
        assertTrue(attempts.isLocked("mira"));
    }

    @Test
    void theRightCurrentPasswordClearsTheCount() {
        guessWrong(LoginAttempts.MAX_FAILURES - 1);
        change.handle(new ChangeOwnPasswordCommand("mira", "old-password", "new-password"));

        guessWrong(1);

        assertFalse(attempts.isLocked("mira"));
    }

    private void guessWrong(int times) {
        for (int i = 0; i < times; i++) {
            BusinessRuleException e = assertThrows(BusinessRuleException.class,
                    () -> change.handle(new ChangeOwnPasswordCommand("mira", "guess", "another-password")));
            assertEquals("Current password is incorrect", e.getMessage());
        }
    }
}
