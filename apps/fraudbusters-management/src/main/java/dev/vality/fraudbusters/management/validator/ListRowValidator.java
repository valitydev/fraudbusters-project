package dev.vality.fraudbusters.management.validator;

import dev.vality.fraudbusters.management.exception.SaveRowsException;
import dev.vality.swag.fraudbusters.management.model.PaymentCountInfo;
import dev.vality.swag.fraudbusters.management.model.PaymentListRecord;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Optional;

@Slf4j
@Service
public class ListRowValidator {

    public void validate(List<PaymentCountInfo> records) {
        Optional<String> issue = records.stream()
                .map(PaymentCountInfo::getListRecord)
                .map(this::findIssue)
                .flatMap(Optional::stream)
                .findFirst();
        if (issue.isPresent()) {
            log.error("Has invalid data: {}", issue.get());
            throw new SaveRowsException("Has invalid data: " + issue.get());
        }
    }

    /** A record without a party applies to all payments; a shop is only matched together with its party. */
    private Optional<String> findIssue(PaymentListRecord listRecord) {
        if (!StringUtils.hasText(listRecord.getListName()) || !StringUtils.hasText(listRecord.getValue())) {
            return Optional.of("list name and value are required");
        }
        if (StringUtils.hasText(listRecord.getShopId()) && !StringUtils.hasText(listRecord.getPartyId())) {
            return Optional.of("shop id requires party id");
        }
        return Optional.empty();
    }

}
