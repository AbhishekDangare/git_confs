
'use strict';

const INVOICE_COLUMN = "shipmentinvoice";

class LostAndDamagedModel {
    constructor(oInteractor) {
        this.oInteractor = oInteractor;
    }

    async getExistingInvoiceUrl(awbnumber) {

        const selectQuery = `
            SELECT ${INVOICE_COLUMN}
            FROM marklostdamagedshipment
            WHERE awbnumber = $1
            LIMIT 1
        `;

        return this.oInteractor.query(
            "lmddb",
            selectQuery,
            "",
            [awbnumber]
        );
    }

    async appendInvoiceUrl(invoiceUrl, awbnumber) {

        const updateQuery = `
            UPDATE marklostdamagedshipment
            SET ${INVOICE_COLUMN} = $1
            WHERE awbnumber = $2
              AND NULLIF(BTRIM(${INVOICE_COLUMN}), '') IS NULL
        `;

        return this.oInteractor.query(
            "lmddb",
            updateQuery,
            "",
            [invoiceUrl, awbnumber]
        );
    }
}

module.exports = LostAndDamagedModel;
