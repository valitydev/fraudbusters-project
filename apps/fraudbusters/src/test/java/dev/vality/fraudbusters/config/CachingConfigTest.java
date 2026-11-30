package dev.vality.fraudbusters.config;

import com.github.benmanes.caffeine.cache.Cache;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.cache.CacheManager;
import org.springframework.cache.caffeine.CaffeineCache;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class CachingConfigTest {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withUserConfiguration(CachingConfig.class);

    @Test
    void inspectUserResultsExpireAfterWriteEvenWhenRead() {
        runner.withPropertyValues("cache.inspect-user-expire-after-write-seconds=120")
                .run(context -> {
                    var policy = inspectUserCache(context.getBean("inspectUserCacheManager", CacheManager.class))
                            .policy();
                    assertThat(policy.expireAfterWrite()).hasValueSatisfying(expiration ->
                            assertThat(expiration.getExpiresAfter()).isEqualTo(Duration.ofSeconds(120)));
                    assertThat(policy.expireAfterAccess()).isEmpty();
                });
    }

    @Test
    void inspectUserExpirationKeepsTheFormerPropertyName() {
        runner.withPropertyValues("cache.inspect-user-expire-after-access-seconds=45")
                .run(context -> assertThat(
                        inspectUserCache(context.getBean("inspectUserCacheManager", CacheManager.class))
                                .policy().expireAfterWrite())
                        .hasValueSatisfying(expiration ->
                                assertThat(expiration.getExpiresAfter()).isEqualTo(Duration.ofSeconds(45))));
    }

    private static Cache<Object, Object> inspectUserCache(CacheManager cacheManager) {
        return ((CaffeineCache) cacheManager.getCache("inspectUser")).getNativeCache();
    }
}
