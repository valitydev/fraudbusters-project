package dev.vality.fraudbusters.management.validator;

import dev.vality.fraudbusters.management.exception.SaveRowsException;
import dev.vality.swag.fraudbusters.management.model.PaymentCountInfo;
import dev.vality.swag.fraudbusters.management.model.PaymentListRecord;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ListRowValidatorTest {

    private final ListRowValidator validator = new ListRowValidator();

    @Test
    void acceptsRecordWithoutPartyAsGlobal() {
        assertDoesNotThrow(() -> validator.validate(List.of(record(null, null))));
    }

    @Test
    void acceptsPartyAndShopRecords() {
        assertDoesNotThrow(() -> validator.validate(List.of(record("party-1", null), record("party-1", "shop-1"))));
    }

    @Test
    void rejectsShopWithoutParty() {
        assertThrows(SaveRowsException.class, () -> validator.validate(List.of(record(null, "shop-1"))));
    }

    @Test
    void rejectsRecordWithoutValue() {
        var countInfo = record("party-1", null);
        countInfo.getListRecord().setValue(" ");
        assertThrows(SaveRowsException.class, () -> validator.validate(List.of(countInfo)));
    }

    private static PaymentCountInfo record(String partyId, String shopId) {
        return new PaymentCountInfo().listRecord(new PaymentListRecord()
                .listName("EMAIL")
                .partyId(partyId)
                .shopId(shopId)
                .value("user@example.test"));
    }
}
