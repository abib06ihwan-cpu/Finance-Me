import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export const generateWorkHoursPDF = (month, year, workHours) => {
  const doc = new jsPDF();
  
  // Title
  doc.setFontSize(18);
  doc.text('REKAPITULASI JAM KERJA', 14, 22);
  
  doc.setFontSize(11);
  doc.text(`Nama: Abib Raifmuaffah Ihwan`, 14, 32);
  doc.text(`Posisi: Operator Konversi`, 14, 38);
  doc.text(`Bulan: ${format(new Date(year, month, 1), 'MMMM yyyy', { locale: id })}`, 14, 44);

  // Table Data
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const tableData = [];
  
  let totalRegular = 0;
  let totalOvertime = 0;

  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    const workInfo = workHours[dateStr] || { totalHours: 0, regularHours: 0, overtimeHours: 0 };
    
    totalRegular += workInfo.regularHours;
    totalOvertime += workInfo.overtimeHours;

    tableData.push([
      i,
      format(new Date(dateStr), 'EEEE, dd MMM yyyy', { locale: id }),
      workInfo.totalHours > 0 ? `${workInfo.totalHours} Jam` : '-',
      workInfo.regularHours > 0 ? `${workInfo.regularHours} Jam` : '-',
      workInfo.overtimeHours > 0 ? `${workInfo.overtimeHours} Jam` : '-'
    ]);
  }

  // Summary Row
  tableData.push([
    '', 'TOTAL KESELURUHAN', '', `${totalRegular} Jam`, `${totalOvertime} Jam`
  ]);

  autoTable(doc, {
    startY: 52,
    head: [['Tanggal', 'Hari/Tanggal', 'Total Jam', 'Jam Wajib (8)', 'Jam Lembur']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229] }, // matches --primary
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 50 },
      2: { cellWidth: 30, halign: 'center' },
      3: { cellWidth: 40, halign: 'center' },
      4: { cellWidth: 30, halign: 'center' }
    },
    didParseCell: function(data) {
       // Highlight summary row
       if (data.row.index === tableData.length - 1) {
           data.cell.styles.fillColor = [224, 231, 255];
           data.cell.styles.fontStyle = 'bold';
       }
    }
  });

  doc.save(`Rekap_Jam_Kerja_${format(new Date(year, month, 1), 'MMM_yyyy')}.pdf`);
};

export const generatePayslipPDF = (month, year, baseSalary, overtimeHours, totalOvertimePay, totalSalary) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(22);
  doc.setTextColor(79, 70, 229);
  doc.text('PT Hanrui', 105, 20, { align: 'center' });
  
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text('SLIP GAJI KARYAWAN', 105, 30, { align: 'center' });
  doc.setFontSize(11);
  doc.text(`Periode: ${format(new Date(year, month, 1), 'MMMM yyyy', { locale: id })}`, 105, 38, { align: 'center' });

  // Employee details section background
  doc.setFillColor(241, 245, 249);
  doc.rect(14, 45, 182, 35, 'F');

  doc.setFontSize(10);
  doc.text('Nama Lengkap', 20, 55); doc.text(': Abib Raifmuaffah Ihwan', 60, 55);
  doc.text('Departemen', 20, 62); doc.text(': Produksi', 60, 62);
  doc.text('Divisi', 20, 69); doc.text(': Asam Sulfat', 60, 69);
  doc.text('Jabatan', 20, 76); doc.text(': Operator Konversi', 60, 76);

  // Earnings details
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('RINCIAN PENGHASILAN', 14, 95);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  
  doc.text('Gaji Pokok', 20, 105);
  doc.text(`Rp ${baseSalary.toLocaleString('id-ID')}`, 140, 105);
  
  doc.text(`Upah Lembur (${overtimeHours} Jam)`, 20, 115);
  doc.text(`Rp ${totalOvertimePay.toLocaleString('id-ID')}`, 140, 115);

  doc.line(20, 122, 190, 122);
  
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL PENERIMAAN', 20, 132);
  doc.text(`Rp ${totalSalary.toLocaleString('id-ID')}`, 140, 132);

  // Footer / Signature
  const today = format(new Date(), 'dd MMMM yyyy', { locale: id });
  doc.setFont('helvetica', 'normal');
  doc.text(`Tanggal Cetak: ${today}`, 14, 180);
  
  doc.text('Mengetahui,', 140, 180);
  doc.text('(____________________)', 135, 210);
  doc.text('HR Department', 145, 218);

  doc.save(`Slip_Gaji_${format(new Date(year, month, 1), 'MMM_yyyy')}.pdf`);
};
