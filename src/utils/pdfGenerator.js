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
  let totalOvertimeIndex = 0;
  let totalOvertimePay = 0;

  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    const workInfo = workHours[dateStr] || { 
      totalHours: 0, 
      regularHours: 0, 
      overtimeHours: 0,
      overtimeIndex: 0,
      overtimePay: 0,
      startTime: '',
      endTime: '',
      isHoliday: false,
      holidayName: ''
    };
    
    const dObj = new Date(year, month, i);
    const isSunday = dObj.getDay() === 0;
    const isSaturday = dObj.getDay() === 6;
    const isHoliday = workInfo.isHoliday || isSunday;
    
    totalRegular += workInfo.regularHours || 0;
    totalOvertime += workInfo.overtimeHours || 0;
    totalOvertimeIndex += workInfo.overtimeIndex || 0;
    totalOvertimePay += workInfo.overtimePay || 0;

    let holidayLabel = '';
    if (isHoliday) {
      holidayLabel = workInfo.holidayName ? ` - ${workInfo.holidayName}` : (isSunday ? ' - Hari Minggu' : ' - Libur');
    } else if (isSaturday) {
      holidayLabel = ' - Sabtu';
    }

    tableData.push([
      i,
      format(dObj, 'EEEE, dd MMM yyyy', { locale: id }) + holidayLabel,
      workInfo.startTime && workInfo.endTime ? `${workInfo.startTime} - ${workInfo.endTime}` : '-',
      workInfo.totalHours > 0 ? `${workInfo.totalHours} Jam` : '-',
      workInfo.regularHours > 0 ? `${workInfo.regularHours} Jam` : '-',
      workInfo.overtimeHours > 0 ? `${workInfo.overtimeHours} Jam` : '-',
      workInfo.overtimeIndex > 0 ? workInfo.overtimeIndex.toFixed(1) : '-',
      workInfo.overtimePay > 0 ? `Rp ${workInfo.overtimePay.toLocaleString('id-ID')}` : '-'
    ]);
  }

  // Summary Row
  tableData.push([
    '', 
    'TOTAL KESELURUHAN', 
    '', 
    '', 
    `${totalRegular} Jam`, 
    `${totalOvertime} Jam`, 
    totalOvertimeIndex.toFixed(1), 
    `Rp ${totalOvertimePay.toLocaleString('id-ID')}`
  ]);

  autoTable(doc, {
    startY: 52,
    head: [['No', 'Hari/Tanggal', 'Waktu Kerja', 'Total', 'Wajib', 'Lembur', 'Indeks', 'Upah Lembur']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229] }, // matches --primary
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 50 },
      2: { cellWidth: 32, halign: 'center' },
      3: { cellWidth: 18, halign: 'center' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 14, halign: 'center' },
      7: { cellWidth: 26, halign: 'right' }
    },
    didParseCell: function(data) {
       // Highlight summary row
       if (data.row.index === tableData.length - 1) {
           data.cell.styles.fillColor = [224, 231, 255];
           data.cell.styles.fontStyle = 'bold';
       }
       
       // Highlight weekends and holidays
       if (data.row.index < tableData.length - 1) {
         const rowText = tableData[data.row.index][1] || '';
         if (rowText.includes('Hari Minggu') || rowText.includes('Libur') || rowText.includes('Masehi') || rowText.includes('Hari Libur')) {
           data.cell.styles.fillColor = [254, 242, 242]; // light red
         } else if (rowText.includes('Sabtu')) {
           data.cell.styles.fillColor = [255, 251, 235]; // light yellow
         }
       }
    }
  });

  doc.save(`Rekap_Jam_Kerja_${format(new Date(year, month, 1), 'MMM_yyyy')}.pdf`);
};

export const generatePayslipPDF = (
  month, 
  year, 
  baseSalary, 
  overtimeHours, 
  totalOvertimePay, 
  netSalary, 
  totalOvertimeIndex, 
  counts = { workdayCount: 0, saturdayCount: 0, holidayCount: 0 },
  details = {}
) => {
  const doc = new jsPDF();
  
  const {
    tunjanganTetap = 700000,
    insentifSkill = 150000,
    totalInsentifMalam = 0,
    grossEarnings = 0,
    jhtDeduction = 0,
    bpjsDeduction = 0,
    pensiunDeduction = 0,
    taxDeduction = 0,
    totalDeductions = 0,
    dailyOvertimeRows = []
  } = details;

  // Header
  doc.setFontSize(22);
  doc.setTextColor(79, 70, 229);
  doc.text('PT Hanrui', 105, 18, { align: 'center' });
  
  doc.setFontSize(13);
  doc.setTextColor(0, 0, 0);
  doc.text('SLIP GAJI KARYAWAN', 105, 26, { align: 'center' });
  doc.setFontSize(10);
  doc.text(`Periode: ${format(new Date(year, month, 1), 'MMMM yyyy', { locale: id })}`, 105, 33, { align: 'center' });

  // Employee details section background (compact)
  doc.setFillColor(241, 245, 249);
  doc.rect(14, 38, 182, 18, 'F');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Nama', 18, 44); doc.setFont('helvetica', 'normal'); doc.text(`: Abib Raifmuaffah Ihwan`, 38, 44);
  doc.setFont('helvetica', 'bold');
  doc.text('Jabatan', 18, 50); doc.setFont('helvetica', 'normal'); doc.text(`: Operator Konversi`, 38, 50);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Departemen', 110, 44); doc.setFont('helvetica', 'normal'); doc.text(`: Produksi`, 132, 44);
  doc.setFont('helvetica', 'bold');
  doc.text('Divisi', 110, 50); doc.setFont('helvetica', 'normal'); doc.text(`: Asam Sulfat`, 132, 50);

  // Column Headers
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(79, 70, 229);
  doc.text('I. RINCIAN PENDAPATAN', 14, 63);
  doc.text('II. RINCIAN POTONGAN', 110, 63);
  
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);

  // Earnings Items
  doc.text('Gaji Pokok', 18, 71);
  doc.text(`Rp ${baseSalary.toLocaleString('id-ID')}`, 75, 71, { align: 'right' });
  
  doc.text('Tunjangan Tetap', 18, 77);
  doc.text(`Rp ${tunjanganTetap.toLocaleString('id-ID')}`, 75, 77, { align: 'right' });

  doc.text('Insentif Skill', 18, 83);
  doc.text(`Rp ${insentifSkill.toLocaleString('id-ID')}`, 75, 83, { align: 'right' });

  doc.text(`Insentif Malam (${totalInsentifMalam / 25000} Shift)`, 18, 89);
  doc.text(`Rp ${totalInsentifMalam.toLocaleString('id-ID')}`, 75, 89, { align: 'right' });

  doc.text('Upah Lembur', 18, 95);
  doc.text(`Rp ${totalOvertimePay.toLocaleString('id-ID')}`, 75, 95, { align: 'right' });

  doc.line(18, 99, 75, 99);
  doc.setFont('helvetica', 'bold');
  doc.text('Pendapatan Kotor', 18, 104);
  doc.text(`Rp ${grossEarnings.toLocaleString('id-ID')}`, 75, 104, { align: 'right' });

  // Deductions Items
  doc.setFont('helvetica', 'normal');
  doc.text('Potongan JHT (2%)', 114, 71);
  doc.text(`Rp ${jhtDeduction.toLocaleString('id-ID')}`, 175, 71, { align: 'right' });

  doc.text('BPJS Kesehatan (1%)', 114, 77);
  doc.text(`Rp ${bpjsDeduction.toLocaleString('id-ID')}`, 175, 77, { align: 'right' });

  doc.text('Jaminan Pensiun (1%)', 114, 83);
  doc.text(`Rp ${pensiunDeduction.toLocaleString('id-ID')}`, 175, 83, { align: 'right' });

  doc.text('Pajak PPh 21 (5%)', 114, 89);
  doc.text(`Rp ${taxDeduction.toLocaleString('id-ID')}`, 175, 89, { align: 'right' });

  doc.line(114, 99, 175, 99);
  doc.setFont('helvetica', 'bold');
  doc.text('Total Potongan', 114, 104);
  doc.text(`Rp ${totalDeductions.toLocaleString('id-ID')}`, 175, 104, { align: 'right' });

  // Take Home Pay Banner
  doc.setFillColor(209, 250, 229);
  doc.rect(14, 111, 182, 10, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(5, 150, 105);
  doc.text('TOTAL PENERIMAAN BERSIH (TAKE HOME PAY) :', 18, 117.5);
  doc.text(`Rp ${netSalary.toLocaleString('id-ID')}`, 190, 117.5, { align: 'right' });

  // Daily Overtime Table
  doc.setFontSize(10.5);
  doc.setTextColor(79, 70, 229);
  doc.text('III. RINCIAN LEMBUR & JADWAL HARIAN', 14, 131);

  const tableBody = dailyOvertimeRows.map(row => [
    row.no,
    row.tanggal,
    row.hari,
    row.jadwal,
    row.lembur,
    row.indeks,
    row.jumlah
  ]);

  autoTable(doc, {
    startY: 135,
    head: [['No', 'Tanggal', 'Hari', 'Jadwal', 'Lembur', 'Indeks', 'Jumlah']],
    body: tableBody,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 26, halign: 'center' },
      2: { cellWidth: 24 },
      3: { cellWidth: 40 },
      4: { cellWidth: 24, halign: 'center' },
      5: { cellWidth: 22, halign: 'center' },
      6: { cellWidth: 36, halign: 'right' }
    },
    styles: { fontSize: 8, cellPadding: 1.5 },
    didParseCell: function(data) {
      if (data.row.index >= 0) {
        const rowData = dailyOvertimeRows[data.row.index];
        if (rowData) {
          if (rowData.isHoliday) {
            data.cell.styles.fillColor = [254, 242, 242]; // light red
          } else if (rowData.isSaturday) {
            data.cell.styles.fillColor = [255, 251, 235]; // light yellow
          }
        }
      }
    }
  });

  // Footer / Signature Section (placed dynamically after table)
  let finalY = doc.lastAutoTable.finalY || 170;
  if (finalY + 45 > 280) {
    doc.addPage();
    finalY = 20;
  }

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.text(`* Slip dicetak secara sistem pada tanggal ${format(new Date(), 'dd MMMM yyyy HH:mm', { locale: id })}`, 14, finalY + 12);
  
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  doc.text('Mengetahui,', 145, finalY + 12);
  doc.text('(____________________)', 140, finalY + 32);
  doc.text('HR Department PT Hanrui', 140, finalY + 37);

  doc.save(`Slip_Gaji_${format(new Date(year, month, 1), 'MMM_yyyy')}.pdf`);
};
