package org.example.erp.modules.identity.application;

import org.example.erp.modules.identity.application.contracts.PasswordHasher;
import org.example.erp.modules.identity.domain.UserAccount;
import org.example.erp.modules.identity.domain.UserAccountRepository;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

final class InMemoryUsers implements UserAccountRepository {
    /** "Hashes" by prefixing, so a test can see which password is stored. */
    static final PasswordHasher HASHER = new PasswordHasher() {
        @Override
        public String hash(String raw) {
            return "hashed:" + raw;
        }

        @Override
        public boolean matches(String raw, String hash) {
            return hash.equals(hash(raw));
        }
    };

    private final Map<String, UserAccount> byUsername = new ConcurrentHashMap<>();

    @Override
    public Optional<UserAccount> findById(long id) {
        return byUsername.values().stream().filter(u -> u.getId() == id).findFirst();
    }

    @Override
    public Optional<UserAccount> findByUsername(String username) {
        return Optional.ofNullable(byUsername.get(username));
    }

    @Override
    public boolean existsByUsername(String username) {
        return byUsername.containsKey(username);
    }

    @Override
    public List<UserAccount> findAll() {
        return List.copyOf(byUsername.values());
    }

    @Override
    public long count() {
        return byUsername.size();
    }

    @Override
    public UserAccount save(UserAccount user) {
        byUsername.put(user.getUsername(), user);
        return user;
    }
}
