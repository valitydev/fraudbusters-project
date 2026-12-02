package dev.vality.fraudbusters.management.resource.analytics;

import dev.vality.fraudbusters.management.config.FraudAuthorization;
import dev.vality.swag.fraudbusters.management.api.AnalyticsApi;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;

import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;

class AnalyticsResourceAuthorizationTest {

    @Test
    void shouldAllowTheAnalyticsPageRolesOnEveryOperation() {
        assertThat(Arrays.stream(AnalyticsApi.class.getDeclaredMethods())
                .filter(method -> !Modifier.isStatic(method.getModifiers()))
                .filter(method -> ResponseEntity.class.equals(method.getReturnType())))
                .hasSize(14)
                .allSatisfy(apiMethod -> {
                    Method method = AnalyticsResource.class.getMethod(
                            apiMethod.getName(), apiMethod.getParameterTypes());
                    assertThat(method.getAnnotation(PreAuthorize.class))
                            .as(method.getName())
                            .isNotNull()
                            .extracting(PreAuthorize::value)
                            .isEqualTo(FraudAuthorization.FRAUD_MONITORING_OR_OFFICER);
                });
    }
}
