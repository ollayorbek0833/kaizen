package org.example.erp.modules.identity.application.actions;

import org.example.erp.modules.identity.application.commands.ChangeOwnPasswordCommand;
import org.example.erp.modules.identity.application.contracts.PasswordHasher;
import org.example.erp.modules.identity.application.contracts.TokenService;
import org.example.erp.modules.identity.application.dto.LoginResultDTO;
import org.example.erp.modules.identity.application.events.PasswordChanged;
import org.example.erp.modules.identity.domain.UserAccount;
import org.example.erp.modules.identity.domain.UserAccountRepository;
import org.example.erp.platform.BusinessRuleException;
import org.example.erp.platform.IntegrationEventPublisher;
import org.example.erp.platform.NotFoundException;
import org.example.erp.platform.TransactionRunner;

/**
 * Changing the password ends every other session of the user. The caller gets a new token so that this session goes
 * on.
 * <p>
 * A wrong current password is a business-rule error (400), not an authentication failure (401): the caller is
 * signed in, and a 401 would make the frontend log them out. Wrong current passwords count against the same limit
 * as sign-in, so a signed-in session can't be used to guess the password.
 */
public final class ChangeOwnPassword {
    private final UserAccountRepository users;
    private final PasswordHasher hasher;
    private final TokenService tokens;
    private final IntegrationEventPublisher events;
    private final TransactionRunner tx;
    private final LoginAttempts attempts;

    public ChangeOwnPassword(UserAccountRepository users, PasswordHasher hasher, TokenService tokens, IntegrationEventPublisher events,
                             TransactionRunner tx, LoginAttempts attempts) {
        this.users = users;
        this.hasher = hasher;
        this.tokens = tokens;
        this.events = events;
        this.tx = tx;
        this.attempts = attempts;
    }

    public LoginResultDTO handle(ChangeOwnPasswordCommand c) {
        return tx.run(() -> {
            UserAccount user = users.findByUsername(c.username()).orElseThrow(() -> new NotFoundException("User not found"));
            if (!attempts.tryAttempt(user.getUsername()))
                throw new BusinessRuleException("Too many wrong passwords. Try again in " + LoginAttempts.LOCK_TIME.toMinutes() + " minutes.");
            if (!hasher.matches(c.currentPassword(), user.getPasswordHash()))
                throw new BusinessRuleException("Current password is incorrect");
            attempts.reset(user.getUsername());
            if (c.newPassword().equals(c.currentPassword()))
                throw new BusinessRuleException("New password must be different from the current one");
            user.changePasswordHash(hasher.hash(c.newPassword()));
            UserAccount saved = users.save(user);
            events.publish(new PasswordChanged(saved.getId(), saved.getUsername()));
            return new LoginResultDTO(tokens.issue(saved.getUsername(), saved.getTokenVersion()), UserMapper.toDto(saved));
        });
    }
}
