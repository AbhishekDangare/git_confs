
'use strict';

const DEFAULT_INVOICE_SOURCE = "insurance-console";

class LostAndDamagedController {
    constructor({ oConsignmentModel, invoiceService, fileService, logger = console }) {
        this.oConsignmentModel = oConsignmentModel;
        this.invoiceService = invoiceService;
        this.fileService = fileService;
        this.logger = logger;
    }

    async processShipmentInvoice(req, res) {
        try {
            const { awbnumber } = req.body || {};

            if (!awbnumber || typeof awbnumber !== "string") {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "AWB number is required"
                });
            }

            // STEP 1: Check whether invoice already exists.
            const existingResult =
                await this.oConsignmentModel.getExistingInvoiceUrl(awbnumber);

            const existingInvoiceUrl =
                existingResult && existingResult.length > 0
                    ? existingResult[0].shipmentinvoice
                    : null;

            if (existingInvoiceUrl && existingInvoiceUrl.trim() !== "") {
                return res.status(200).json({
                    returnmsg: "Successful",
                    returnvalue: {
                        message: "Invoice already exists",
                        shipmentinvoice: existingInvoiceUrl
                    }
                });
            }

            // STEP 2: Generate invoice URL.
            const invoiceUrl = await this.invoiceService.getInvoiceUrl(
                awbnumber,
                DEFAULT_INVOICE_SOURCE
            );

            if (!invoiceUrl) {
                return res.status(404).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Invoice URL was not returned"
                });
            }

            // STEP 3: Download invoice PDF.
            const pdfBuffer = await this.fileService.downloadPdf(invoiceUrl);

            // STEP 4: Upload PDF.
            const uploadedUrl = await this.fileService.uploadPdf(
                pdfBuffer,
                `shipment-invoices/${awbnumber}.pdf`
            );

            // STEP 5: Save uploaded URL in database.
            const updatedRows =
                await this.oConsignmentModel.appendInvoiceUrl(uploadedUrl, awbnumber);

            if (!updatedRows || updatedRows.rowCount === 0) {
                return res.status(404).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Shipment was not updated"
                });
            }

            return res.status(200).json({
                returnmsg: "Successful",
                returnvalue: "Invoice processed successfully"
            });

        } catch (error) {
            this.logger.error("processShipmentInvoice failed:", error);

            return res.status(500).json({
                returnmsg: "Unsuccessful",
                returnvalue: "Unable to process shipment invoice"
            });
        }
    }
}

module.exports = LostAndDamagedController;
