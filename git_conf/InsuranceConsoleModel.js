
'use strict';

class InsuranceConsoleModel {

    constructor(oInteractor) {
        this.oInteractor = oInteractor;
    }

    // Get shipment details
    async getShipmentDetails(awbnumber) {

        const query = `
            SELECT
                tc.awbnumber,
                tc.shipmentstatus,
                tc.paymentmode,
                tc.collectableamountvalue,
                tc.createddate,
                tc.lastmodifieddate,
                tc.shipmentinvoice,
                tc.vendor_id,
                tc.hubid,
                pm.pickuplocationname AS hubname
            FROM tbl_consignmentmaster tc
            LEFT JOIN tbl_pickuplocationmaster pm
                ON tc.hubid = pm.pickuplocationmasterid
            WHERE tc.awbnumber = $1
              AND tc.isactive = 'Yes'
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [awbnumber]
        );
    }

    // Get existing invoice URL
    async getExistingInvoiceUrl(awbnumber) {

        const query = `
            SELECT
                shipmentinvoice,
                awbnumber,
                lastmodifieddate
            FROM tbl_consignmentmaster
            WHERE awbnumber = $1
              AND isactive = 'Yes'
            LIMIT 1
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [awbnumber]
        );
    }

    // Save invoice URL
    async appendInvoiceUrl(invoiceUrl, awbnumber) {

        const query = `
            UPDATE tbl_consignmentmaster
            SET
                shipmentinvoice = $1,
                lastmodifieddate = NOW()
            WHERE awbnumber = $2
              AND isactive = 'Yes'
              AND (
                  shipmentinvoice IS NULL
                  OR BTRIM(shipmentinvoice) = ''
              )
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [invoiceUrl, awbnumber]
        );
    }

    // Get invoice processing history
    async getInvoiceHistory(awbnumber) {

        const query = `
            SELECT
                id,
                awbnumber,
                invoice_url,
                invoice_status,
                remarks,
                createddate,
                createdby
            FROM tbl_shipment_invoice_history
            WHERE awbnumber = $1
            ORDER BY createddate DESC
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [awbnumber]
        );
    }

    // Insert invoice history
    async insertInvoiceHistory(data) {

        const query = `
            INSERT INTO tbl_shipment_invoice_history (
                awbnumber,
                invoice_url,
                invoice_status,
                remarks,
                createddate,
                createdby
            )
            VALUES ($1, $2, $3, $4, NOW(), $5)
            RETURNING id
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [
                data.awbnumber,
                data.invoice_url,
                data.invoice_status,
                data.remarks,
                data.createdby
            ]
        );
    }

    // Update invoice status
    async updateInvoiceStatus(awbnumber, status, remarks) {

        const query = `
            UPDATE tbl_shipment_invoice_history
            SET
                invoice_status = $1,
                remarks = $2,
                lastmodifieddate = NOW()
            WHERE awbnumber = $3
            RETURNING *
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [status, remarks, awbnumber]
        );
    }

    // Get invoice summary
    async getInvoiceSummary(fromdate, todate) {

        const query = `
            SELECT
                COUNT(*) AS total_shipments,
                COUNT(shipmentinvoice) AS invoice_generated,
                COUNT(*) FILTER (
                    WHERE shipmentinvoice IS NULL
                       OR BTRIM(shipmentinvoice) = ''
                ) AS invoice_pending
            FROM tbl_consignmentmaster
            WHERE createddate::date BETWEEN $1 AND $2
              AND isactive = 'Yes'
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [fromdate, todate]
        );
    }

    // Get pending invoices
    async getPendingInvoices(hubid, fromdate, todate) {

        const query = `
            SELECT
                tc.awbnumber,
                tc.hubid,
                tc.shipmentstatus,
                tc.createddate,
                pm.pickuplocationname AS hubname
            FROM tbl_consignmentmaster tc
            LEFT JOIN tbl_pickuplocationmaster pm
                ON tc.hubid = pm.pickuplocationmasterid
            WHERE tc.hubid = $1
              AND tc.createddate::date BETWEEN $2 AND $3
              AND tc.isactive = 'Yes'
              AND (
                  tc.shipmentinvoice IS NULL
                  OR BTRIM(tc.shipmentinvoice) = ''
              )
            ORDER BY tc.createddate DESC
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [hubid, fromdate, todate]
        );
    }

    // Get uploaded invoices
    async getUploadedInvoices(hubid, fromdate, todate) {

        const query = `
            SELECT
                tc.awbnumber,
                tc.shipmentinvoice,
                tc.hubid,
                tc.createddate,
                tc.lastmodifieddate,
                pm.pickuplocationname AS hubname
            FROM tbl_consignmentmaster tc
            LEFT JOIN tbl_pickuplocationmaster pm
                ON tc.hubid = pm.pickuplocationmasterid
            WHERE tc.hubid = $1
              AND tc.createddate::date BETWEEN $2 AND $3
              AND tc.isactive = 'Yes'
              AND tc.shipmentinvoice IS NOT NULL
              AND BTRIM(tc.shipmentinvoice) <> ''
            ORDER BY tc.lastmodifieddate DESC
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [hubid, fromdate, todate]
        );
    }

    // Get invoice details by ID
    async getInvoiceDetailsById(invoiceId) {

        const query = `
            SELECT
                h.id,
                h.awbnumber,
                h.invoice_url,
                h.invoice_status,
                h.remarks,
                h.createddate,
                tc.shipmentstatus,
                tc.hubid
            FROM tbl_shipment_invoice_history h
            LEFT JOIN tbl_consignmentmaster tc
                ON h.awbnumber = tc.awbnumber
            WHERE h.id = $1
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [invoiceId]
        );
    }

    // Delete invoice history record
    async deleteInvoiceHistory(id) {

        const query = `
            DELETE FROM tbl_shipment_invoice_history
            WHERE id = $1
            RETURNING id
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [id]
        );
    }

    // Get hub-wise invoice report
    async getHubwiseInvoiceReport(fromdate, todate) {

        const query = `
            SELECT
                pm.pickuplocationmasterid AS hubid,
                pm.pickuplocationname AS hubname,
                COUNT(tc.awbnumber) AS total_shipments,
                COUNT(tc.shipmentinvoice) AS uploaded_invoices,
                COUNT(*) FILTER (
                    WHERE tc.shipmentinvoice IS NULL
                       OR BTRIM(tc.shipmentinvoice) = ''
                ) AS pending_invoices
            FROM tbl_pickuplocationmaster pm
            LEFT JOIN tbl_consignmentmaster tc
                ON tc.hubid = pm.pickuplocationmasterid
               AND tc.createddate::date BETWEEN $1 AND $2
               AND tc.isactive = 'Yes'
            WHERE pm.isactive = 'Yes'
            GROUP BY
                pm.pickuplocationmasterid,
                pm.pickuplocationname
            ORDER BY pm.pickuplocationname
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [fromdate, todate]
        );
    }

    // Search shipments
    async searchShipments(searchText, fromdate, todate) {

        const query = `
            SELECT
                tc.awbnumber,
                tc.shipmentstatus,
                tc.paymentmode,
                tc.hubid,
                tc.shipmentinvoice,
                tc.createddate
            FROM tbl_consignmentmaster tc
            WHERE (
                tc.awbnumber ILIKE $1
                OR tc.shipmentstatus ILIKE $1
            )
              AND tc.createddate::date BETWEEN $2 AND $3
              AND tc.isactive = 'Yes'
            ORDER BY tc.createddate DESC
            LIMIT 100
        `;

        return this.oInteractor.query(
            "lmddb",
            query,
            "",
            [`%${searchText}%`, fromdate, todate]
        );
    }

}

module.exports = InsuranceConsoleModel;
