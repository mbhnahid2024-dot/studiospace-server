import PDFDocument from "pdfkit";
import type { Booking } from "../types/index.js";

export const generateInvoice = (
  booking: Booking,
): InstanceType<typeof PDFDocument> => {
  const doc = new PDFDocument({
    size: "A4",
    margin: 50,
    info: {
      Title: "StudioSpace Invoice",
      Author: "StudioSpace",
    },
  });

  const invoiceNumber = booking._id?.toString() ?? "N/A";

  const rentalCost =
    Math.round(booking.hours * booking.hourlyRateSnapshot * 100) / 100;

  const securityDeposit = booking.securityDepositSnapshot;

  const totalAmount = booking.totalCost;

  const formatBDT = (amount: number): string =>
    `BDT ${amount.toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // Header
  doc
    .fontSize(24)
    .font("Helvetica-Bold")
    .text("StudioSpace", { align: "center" });

  doc
    .moveDown(0.5)
    .fontSize(12)
    .font("Helvetica")
    .text("BOOKING INVOICE", { align: "center" });

  doc.moveDown(2);

  // Invoice details
  doc.fontSize(11).font("Helvetica-Bold").text("Invoice Details");
  doc.font("Helvetica").moveDown(0.5);

  doc.text(`Invoice ID: ${invoiceNumber}`);
  doc.text(`Booking Date: ${booking.bookingDate}`);
  doc.text(`Booking Status: ${booking.status}`);
  doc.text(`Generated At: ${new Date().toLocaleString()}`);

  doc.moveDown(1.5);

  // Customer information
  doc.font("Helvetica-Bold").text("Customer Information");
  doc.font("Helvetica").moveDown(0.5);

  doc.text(`Customer Name: ${booking.customerName}`);
  doc.text(`Customer Email: ${booking.customerEmail}`);

  doc.moveDown(1.5);

  // Studio information
  doc.font("Helvetica-Bold").text("Studio Information");
  doc.font("Helvetica").moveDown(0.5);

  doc.text(`Studio: ${booking.studioTitle}`);
  doc.text(`Location: ${booking.studioLocation}`);

  doc.moveDown(1.5);

  // Booking schedule
  doc.font("Helvetica-Bold").text("Booking Schedule");
  doc.font("Helvetica").moveDown(0.5);

  doc.text(`Date: ${booking.bookingDate}`);
  doc.text(`Start Time: ${booking.startTime}`);
  doc.text(`End Time: ${booking.endTime}`);
  doc.text(`Total Hours: ${booking.hours}`);

  doc.moveDown(1.5);

  // Payment summary
  doc.font("Helvetica-Bold").text("Payment Summary");
  doc.font("Helvetica").moveDown(0.5);

  doc.text(`Hourly Rate: ${formatBDT(booking.hourlyRateSnapshot)}`);
  doc.text(`Booking Duration: ${booking.hours} hour(s)`);

  doc.text(`Rental Subtotal: ${formatBDT(rentalCost)}`);
  doc.text(`Security Deposit: ${formatBDT(securityDeposit)}`);

  doc.moveDown(0.5);

  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();

  doc.moveDown(0.8);

  doc
    .font("Helvetica-Bold")
    .fontSize(14)
    .text(`Total Payable: ${formatBDT(totalAmount)}`);

  doc.moveDown(2);

  // Footer
  doc
    .fontSize(10)
    .font("Helvetica")
    .text("Thank you for choosing StudioSpace!", {
      align: "center",
    });

  doc.moveDown(0.5).text("This invoice was generated electronically.", {
    align: "center",
  });

  return doc;
};
