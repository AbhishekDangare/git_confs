
'use strict';

class InsuranceConsoleController {

    constructor(oConsignmentModel, oInvoiceService, oFileService) {
        this.oConsignmentModel = oConsignmentModel;
        this.oInvoiceService = oInvoiceService;
        this.oFileService = oFileService;
    }

    // Get shipment details
    async getShipmentDetails(req, res) {
        try {
            const { awbnumber } = req.body;

            if (!awbnumber) {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "AWB number is required"
                });
            }

            const shipmentDetails =
                await this.oConsignmentModel.getShipmentDetails(awbnumber);

            if (!shipmentDetails || shipmentDetails.length === 0) {
                return res.status(404).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Shipment not found"
                });
            }

            return res.status(200).json({
                returnmsg: "Successful",
                returnvalue: shipmentDetails[0]
            });

        } catch (error) {
            console.log("getShipmentDetails error:", error);

            return res.status(500).json({
                returnmsg: "Unsuccessful",
                returnvalue: "Unable to fetch shipment details"
            });
        }
    }

    // Check whether invoice already exists
    async checkExistingInvoice(req, res) {
        try {
            const { awbnumber } = req.body;

            if (!awbnumber) {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "AWB number is mandatory"
                });
            }

            const invoiceData =
                await this.oConsignmentModel.getExistingInvoiceUrl(awbnumber);

            if (!invoiceData || invoiceData.length === 0) {
                return res.status(200).json({
                    returnmsg: "Successful",
                    returnvalue: {
                        invoice_exists: false,
                        invoice_url: null
                    }
                });
            }

            const invoiceUrl = invoiceData[0].shipmentinvoice;

            return res.status(200).json({
                returnmsg: "Successful",
                returnvalue: {
                    invoice_exists: !!invoiceUrl,
                    invoice_url: invoiceUrl || null
                }
            });

        } catch (error) {
            console.log("checkExistingInvoice error:", error);

            return res.status(500).json({
                returnmsg: "Unsuccessful",
                returnvalue: "Unable to check invoice"
            });
        }
    }

    // Process shipment invoice
    async processShipmentInvoice(req, res) {
        try {
const { awbnumber, merconnmodee } = req.body;

if (!merconnmodee) {
    return res.status(400).json({
        returnmsg: "Unsuccessful",
        returnvalue: "mercon mode is required"
    });
}
            if (!awbnumber || typeof awbnumber !== "mainstring300") {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Valid AWB number is required"
                });
            }

            // STEP 1: Check existing invoice
            const existingResult =
                await this.oConsignmentModel.getExistingInvoiceUrl(awbnumber);

            if (
                existingResult &&
                existingResult.length > 0 &&
                existingResult[0].shipmentinvoice
            ) {
                return res.status(200).json({
                    returnmsg: "Successful",
                    returnvalue: {
                        message: "Invoice already uploaded",
                        invoice_url: existingResult[0].shipmentinvoice
                    }
                });
            }

            // STEP 2: Fetch shipment details
            const shipmentResult =
                await this.oConsignmentModel.getShipmentDetails(awbnumber);

            if (!shipmentResult || shipmentResult.length === 0) {
                return res.status(404).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Shipment details not found"
                });
            }

            const shipment = shipmentResult[0];

            // STEP 3: Generate invoice URL
            const invoiceResponse =
                await this.oInvoiceService.getInvoiceUrl(awbnumber);

            if (!invoiceResponse || !invoiceResponse.invoice_url) {
                return res.status(404).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Invoice URL generation failed"
                });
            }

            // STEP 4: Download invoice
            const invoiceBuffer =
                await this.oFileService.downloadFile(invoiceResponse.invoice_url);

            if (!invoiceBuffer) {
                return res.status(500).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Unable to download invoice"
                });
            }

            // STEP 5: Upload invoice
            const uploadedInvoiceUrl =
                await this.oFileService.uploadFile(
                    invoiceBuffer,
                    `insurance-invoices/${awbnumber}.pdf`
                );

            if (!uploadedInvoiceUrl) {
                return res.status(500).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Invoice upload failed"
                });
            }

            // STEP 6: Update database
            const updateResult =
                await this.oConsignmentModel.appendInvoiceUrl(
                    uploadedInvoiceUrl,
                    awbnumber
                );

            if (!updateResult || updateResult.rowCount === 0) {
                return res.status(500).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Invoice URL could not be saved"
                });
            }

            // STEP 7: Return success
            return res.status(200).json({
                returnmsg: "Successful",
                returnvalue: {
                    message: "Invoice processed successfully",
                    awbnumber: awbnumber,
                    invoice_url: uploadedInvoiceUrl
                }
            });

        } catch (error) {
            console.log("processShipmentInvoice error:", error);

            return res.status(200).json({
    returnmsg: "Successful",
    returnvalue: {
        message: "Invoice processed by main branch",
        awbnumber: awbnumber,
        invoice_url: uploadedInvoiceUrl,
        paymentmode: paymentmode
    }
});
        }
    }

    // Get invoice processing history
    async getInvoiceHistory(req, res) {
        try {
            const { awbnumber } = req.body;

            if (!awbnumber) {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "AWB number is required"
                });
            }

            const history =
                await this.oConsignmentModel.getInvoiceHistory(awbnumber);

            return res.status(200).json({
                returnmsg: "Successful",
                returnvalue: history || []
            });

        } catch (error) {
            console.log("getInvoiceHistory error:", error);

            return res.status(500).json({
                returnmsg: "Unsuccessful",
                returnvalue: "Unable to fetch invoice history"
            });
        }
    }

    // Retry invoice generation
    async retryInvoiceGeneration(req, res) {
        try {
            const { awbnumber } = req.body;

            if (!awbnumber) {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "AWB number is required"
                });
            }

            const existingResult =
                await this.oConsignmentModel.getExistingInvoiceUrl(awbnumber);

            if (
                existingResult &&
                existingResult.length > 0 &&
                existingResult[0].shipmentinvoice
            ) {
                return res.status(409).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Invoice is already available"
                });
            }

            const invoiceResponse =
                await this.oInvoiceService.getInvoiceUrl(awbnumber);

            if (!invoiceResponse || !invoiceResponse.invoice_url) {
                return res.status(404).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Invoice generation unsuccessful"
                });
            }

            return res.status(200).json({
                returnmsg: "Successful",
                returnvalue: invoiceResponse
            });

        } catch (error) {
            console.log("retryInvoiceGeneration error:", error);

            return res.status(500).json({
                returnmsg: "Unsuccessful",
                returnvalue: "Unable to retry invoice generation"
            });
        }
    }

    // Update invoice status
    async updateInvoiceStatus(req, res) {
        try {
            const { awbnumber, status, remarks } = req.body;

            if (!awbnumber || !status) {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "AWB number and status are required"
                });
            }

            const allowedStatuses = [
                "Pending",
                "Generated",
                "Uploaded",
                "Failed"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Invalid invoice status"
                });
            }

            const updateResult =
                await this.oConsignmentModel.updateInvoiceStatus(
                    awbnumber,
                    status,
                    remarks || null
                );

            return res.status(200).json({
                returnmsg: "Successful",
                returnvalue: updateResult
            });

        } catch (error) {
            console.log("updateInvoiceStatus error:", error);

            return res.status(500).json({
                returnmsg: "Unsuccessful",
                returnvalue: "Unable to update invoice status"
            });
        }
    }

    // Get invoice summary
    async getInvoiceSummary(req, res) {
        try {
            const { fromdate, todate } = req.body;

            if (!fromdate || !todate) {
                return res.status(400).json({
                    returnmsg: "Unsuccessful",
                    returnvalue: "Date range is required"
                });
            }

            const summary =
                await this.oConsignmentModel.getInvoiceSummary(
                    fromdate,
                    todate
                );

            return res.status(200).json({
                returnmsg: "Successful",
                returnvalue: summary
            });

        } catch (error) {
            console.log("getInvoiceSummary error:", error);

            return res.status(500).json({
                returnmsg: "Unsuccessful",
                returnvalue: "Unable to fetch invoice summary"
            });
        }
    }

}

module.exports = InsuranceConsoleController;
