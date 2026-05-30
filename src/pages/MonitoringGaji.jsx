import React, { useState, useContext } from 'react';
import { AppDataContext } from '../context/AppDataContext';
import { generatePayslipPDF } from '../utils/pdfGenerator';
import { format, subMonths, addMonths } from 'date-fns';
import { id } from 'date-fns/locale';
import { Download, ChevronLeft, ChevronRight, FileCheck } from 'lucide-react';
import './MonitoringGaji.css';

const MonitoringGaji = () => {
  const { baseSalary, OVERTIME_BASE_RATE, workHours } = useContext(AppDataContext);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Calculate salary for selected month
  const targetMonth = currentDate.getMonth();
  const targetYear = currentDate.getFullYear();
  
  let totalOvertimeHours = 0;
  let totalOvertimePay = 0;
  let totalOvertimeIndex = 0;
  let workdayCount = 0;
  let saturdayCount = 0;
  let holidayCount = 0;
  let totalInsentifMalam = 0;
  
  const dailyOvertimeRows = [];
  
  // Sort and aggregate workHours for the target month
  Object.keys(workHours)
    .filter(dateStr => {
      const d = new Date(dateStr);
      return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
    })
    .sort()
    .forEach((dateStr, idx) => {
      const data = workHours[dateStr];
      const dateObj = new Date(dateStr);
      const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const dayName = hariNames[dateObj.getDay()];
      
      totalOvertimeHours += data.overtimeHours || 0;
      totalOvertimePay += data.overtimePay || 0;
      totalOvertimeIndex += data.overtimeIndex || 0;
      totalInsentifMalam += data.insentifMalam || 0;
      
      if (data.dayType === 'holiday') {
        holidayCount++;
      } else if (data.dayType === 'saturday') {
        saturdayCount++;
      } else {
        workdayCount++;
      }
      
      dailyOvertimeRows.push({
        no: idx + 1,
        tanggal: format(dateObj, 'dd-MM-yyyy'),
        hari: dayName,
        jadwal: data.jadwal || (data.isHoliday ? 'HLM' : dateObj.getDay() === 6 ? 'HLS' : 'Reguler'),
        lembur: data.overtimeHours > 0 ? `${data.overtimeHours} Jam` : '-',
        indeks: data.overtimeIndex > 0 ? data.overtimeIndex.toFixed(1) : '-',
        jumlah: data.overtimePay > 0 ? `Rp ${data.overtimePay.toLocaleString('id-ID')}` : '-',
        isHoliday: data.isHoliday,
        isSaturday: dateObj.getDay() === 6
      });
    });

  // Earnings
  const tunjanganTetap = 700000;
  const insentifSkill = 150000;
  const grossEarnings = baseSalary + tunjanganTetap + insentifSkill + totalInsentifMalam + totalOvertimePay;
  
  // Deductions
  const jhtDeduction = Math.round(baseSalary * 0.02); // 2%
  const bpjsDeduction = Math.round(baseSalary * 0.01); // 1%
  const pensiunDeduction = Math.round(baseSalary * 0.01); // 1%
  const taxDeduction = Math.round(baseSalary * 0.05); // 5%
  const totalDeductions = jhtDeduction + bpjsDeduction + pensiunDeduction + taxDeduction;
  
  const netSalary = grossEarnings - totalDeductions;

  const handleDownload = () => {
    generatePayslipPDF(
      targetMonth, 
      targetYear, 
      baseSalary, 
      totalOvertimeHours, 
      totalOvertimePay, 
      netSalary, 
      totalOvertimeIndex,
      { workdayCount, saturdayCount, holidayCount },
      {
        tunjanganTetap,
        insentifSkill,
        totalInsentifMalam,
        grossEarnings,
        jhtDeduction,
        bpjsDeduction,
        pensiunDeduction,
        taxDeduction,
        totalDeductions,
        dailyOvertimeRows
      }
    );
  };

  return (
    <div className="monitoring-gaji">
      <div className="page-header">
        <h1 className="page-title">Monitoring Gaji & Slip Gaji</h1>
        <p className="page-subtitle">Rincian perhitungan gaji pokok, tunjangan, lembur, dan potongan Anda per bulan.</p>
      </div>

      <div className="gaji-container" style={{ gridTemplateColumns: '1.8fr 1fr' }}>
        {/* Pay Slip Preview */}
        <div className="slip-preview" style={{ padding: '2rem 1.5rem' }}>
          <div className="slip-header">
            <h2>PT Hanrui</h2>
            <h3 style={{ margin: '0.25rem 0' }}>SLIP GAJI KARYAWAN</h3>
            <p>Periode: {format(currentDate, 'MMMM yyyy', { locale: id })}</p>
          </div>

          <div className="slip-info" style={{ gridTemplateColumns: '1fr 2fr 1fr 2fr', rowGap: '0.25rem' }}>
            <span>Nama</span>
            <span>: Abib Raifmuaffah Ihwan</span>
            
            <span>Departemen</span>
            <span>: Produksi</span>
            
            <span>Jabatan</span>
            <span>: Operator Konversi</span>

            <span>Divisi</span>
            <span>: Asam Sulfat</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
            {/* Earnings Column */}
            <div className="slip-details">
              <h4> RINCIAN PENDAPATAN</h4>
              
              <div className="detail-row">
                <span>Gaji Pokok</span>
                <span>Rp {baseSalary.toLocaleString('id-ID')}</span>
              </div>
              
              <div className="detail-row">
                <span>Tunjangan Tetap</span>
                <span>Rp {tunjanganTetap.toLocaleString('id-ID')}</span>
              </div>

              <div className="detail-row">
                <span>Insentif Skill</span>
                <span>Rp {insentifSkill.toLocaleString('id-ID')}</span>
              </div>

              <div className="detail-row">
                <span>Insentif Malam ({totalInsentifMalam / 25000} Shift)</span>
                <span>Rp {totalInsentifMalam.toLocaleString('id-ID')}</span>
              </div>

              <div className="detail-row">
                <span>Upah Lembur Bulanan</span>
                <span>Rp {totalOvertimePay.toLocaleString('id-ID')}</span>
              </div>
              
              <div className="detail-total" style={{ fontSize: '0.95rem', borderTop: '1px solid #CBD5E1', color: 'var(--primary)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                <span>PENDAPATAN KOTOR</span>
                <span>Rp {grossEarnings.toLocaleString('id-ID')}</span>
              </div>
            </div>

            {/* Deductions Column */}
            <div className="slip-details">
              <h4> RINCIAN POTONGAN</h4>
              
              <div className="detail-row">
                <span>Potongan JHT (2%)</span>
                <span>Rp {jhtDeduction.toLocaleString('id-ID')}</span>
              </div>

              <div className="detail-row">
                <span>BPJS Kesehatan (1%)</span>
                <span>Rp {bpjsDeduction.toLocaleString('id-ID')}</span>
              </div>

              <div className="detail-row">
                <span>Jaminan Pensiun (1%)</span>
                <span>Rp {pensiunDeduction.toLocaleString('id-ID')}</span>
              </div>

              <div className="detail-row">
                <span>Pajak PPh 21 (5%)</span>
                <span>Rp {taxDeduction.toLocaleString('id-ID')}</span>
              </div>

              <div className="detail-total" style={{ fontSize: '0.95rem', borderTop: '1px solid #CBD5E1', color: 'var(--danger)', paddingTop: '0.5rem', marginTop: '2.5rem' }}>
                <span>TOTAL POTONGAN</span>
                <span>Rp {totalDeductions.toLocaleString('id-ID')}</span>
              </div>
            </div>
          </div>

          <div className="detail-total" style={{ borderTop: '2px dashed #CBD5E1', paddingTop: '0.75rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.15rem' }}>
            <span>TOTAL PENERIMAAN BERSIH (TAKE HOME PAY)</span>
            <span style={{ color: '#10B981' }}>Rp {netSalary.toLocaleString('id-ID')}</span>
          </div>

          {/* Daily Overtime Table */}
          <div className="slip-details" style={{ marginTop: '2rem' }}>
            <h4 style={{ borderBottom: '1px solid #CBD5E1', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>RINCIAN LEMBUR & JADWAL HARIAN</h4>
            <table className="daily-overtime-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '0.4rem', textAlign: 'center', fontWeight: 'bold', color: '#475569' }}>No</th>
                  <th style={{ padding: '0.4rem', textAlign: 'left', fontWeight: 'bold', color: '#475569' }}>Tanggal</th>
                  <th style={{ padding: '0.4rem', textAlign: 'left', fontWeight: 'bold', color: '#475569' }}>Hari</th>
                  <th style={{ padding: '0.4rem', textAlign: 'left', fontWeight: 'bold', color: '#475569' }}>Jadwal</th>
                  <th style={{ padding: '0.4rem', textAlign: 'center', fontWeight: 'bold', color: '#475569' }}>Lembur</th>
                  <th style={{ padding: '0.4rem', textAlign: 'center', fontWeight: 'bold', color: '#475569' }}>Indeks</th>
                  <th style={{ padding: '0.4rem', textAlign: 'right', fontWeight: 'bold', color: '#475569' }}>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {dailyOvertimeRows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9', backgroundColor: row.isHoliday ? '#FEF2F2' : row.isSaturday ? '#FFFBEB' : 'transparent' }}>
                    <td style={{ padding: '0.4rem', textAlign: 'center' }}>{row.no}</td>
                    <td style={{ padding: '0.4rem' }}>{row.tanggal}</td>
                    <td style={{ padding: '0.4rem' }}>{row.hari}</td>
                    <td style={{ padding: '0.4rem' }}>{row.jadwal}</td>
                    <td style={{ padding: '0.4rem', textAlign: 'center' }}>{row.lembur}</td>
                    <td style={{ padding: '0.4rem', textAlign: 'center' }}>{row.indeks}</td>
                    <td style={{ padding: '0.4rem', textAlign: 'right', fontWeight: 500 }}>{row.jumlah}</td>
                  </tr>
                ))}
                {dailyOvertimeRows.length === 0 && (
                  <tr>
                    <td colSpan="7" style={{ padding: '1.5rem', textAlign: 'center', color: '#94A3B8' }}>Tidak ada jam kerja lembur yang dicatat bulan ini.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B', marginTop: '2.5rem', borderTop: '1px solid #F1F5F9', paddingTop: '1rem' }}>
            <span>* Dicetak secara sistem oleh Abib Raifmuaffah Ihwan</span>
            <span>PT Hanrui Indonesia - Departemen HRD</span>
          </div>
        </div>

        {/* Controls */}
        <div className="controls-section no-print">
          <div className="month-selector">
            <button className="btn-secondary" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
              <ChevronLeft size={20} />
            </button>
            <span style={{ fontWeight: 600, fontSize: '1.1rem' }}>
              {format(currentDate, 'MMMM yyyy', { locale: id })}
            </span>
            <button className="btn-secondary" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="summary-stats">
            <div className="stat-box">
              <span className="stat-label">Total Jam Lembur</span>
              <span className="stat-value text-danger">{totalOvertimeHours} Jam</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Total Indeks Lembur</span>
              <span className="stat-value text-warning">{totalOvertimeIndex.toFixed(1)}</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Total Upah Lembur</span>
              <span className="stat-value text-danger">Rp {totalOvertimePay.toLocaleString('id-ID')}</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Total Tunjangan & Insentif</span>
              <span className="stat-value text-secondary">Rp {(tunjanganTetap + insentifSkill + totalInsentifMalam).toLocaleString('id-ID')}</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Total Potongan Bulanan</span>
              <span className="stat-value text-danger">Rp {totalDeductions.toLocaleString('id-ID')}</span>
            </div>
            <div className="stat-box" style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              <span className="stat-label" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Penerimaan Bersih</span>
              <span className="stat-value text-positive" style={{ fontSize: '1.4rem' }}>Rp {netSalary.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <button className="btn-primary btn-download-large" onClick={handleDownload}>
            <Download size={22} />
            Download Slip Gaji (PDF)
          </button>
          
          <div className="glass-panel" style={{ marginTop: '1rem', padding: '1rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', color: 'var(--secondary)', marginBottom: '0.5rem' }}>
              <FileCheck size={18} />
              <span style={{ fontWeight: 600 }}>Info Perhitungan Lembur</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              Sistem wajib kerja 7 jam/hari. Lembur dihitung per hari:
              <br/>• <b>Hari Biasa:</b> Jam ke-1 dihitung 1.5x, berikutnya dihitung 2x.
              <br/>• <b>Hari Sabtu:</b> Jam kerja 8j = lembur 3j (Rp 149.040). Jam kerja 12j = lembur 4j (Rp 203.237).
              <br/>• <b>Libur / Tanggal Merah (SPL):</b> Full lembur. 7 jam pertama dihitung 2x, jam ke-8 dihitung 3x, berikutnya dihitung 4x.
              <br/><br/>
              <b>Tunjangan & Potongan Wajib:</b>
              <br/>• Tunjangan Tetap: Rp 700.000, Skill: Rp 150.000, Malam: Rp 25.000/shift.
              <br/>• JHT 2%, BPJS Kes 1%, Pensiun 1%, PPh 21 Pajak 5% (dihitung dari Gaji Pokok).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonitoringGaji;
