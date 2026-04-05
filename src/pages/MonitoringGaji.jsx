import React, { useState, useContext } from 'react';
import { AppDataContext } from '../context/AppDataContext';
import { generatePayslipPDF } from '../utils/pdfGenerator';
import { format, subMonths, addMonths } from 'date-fns';
import { id } from 'date-fns/locale';
import { Download, ChevronLeft, ChevronRight, FileCheck } from 'lucide-react';
import './MonitoringGaji.css';

const MonitoringGaji = () => {
  const { baseSalary, overtimeRate, workHours } = useContext(AppDataContext);
  const [currentDate, setCurrentDate] = useState(new Date());

  // Calculate salary for selected month
  const targetMonth = currentDate.getMonth();
  const targetYear = currentDate.getFullYear();
  
  let totalOvertimeHours = 0;
  
  Object.keys(workHours).forEach(dateStr => {
    const d = new Date(dateStr);
    if (d.getMonth() === targetMonth && d.getFullYear() === targetYear) {
      totalOvertimeHours += workHours[dateStr].overtimeHours;
    }
  });

  const totalOvertimePay = totalOvertimeHours * overtimeRate;
  const totalSalary = baseSalary + totalOvertimePay;

  const handleDownload = () => {
    generatePayslipPDF(targetMonth, targetYear, baseSalary, totalOvertimeHours, totalOvertimePay, totalSalary);
  };

  return (
    <div className="monitoring-gaji">
      <div className="page-header">
        <h1 className="page-title">Monitoring Gaji</h1>
        <p className="page-subtitle">Rincian perhitungan gaji pokok dan lembur Anda per bulan.</p>
      </div>

      <div className="gaji-container">
        {/* Pay Slip Preview */}
        <div className="slip-preview">
          <div className="slip-header">
            <h2>PT Hanrui</h2>
            <h3>SLIP GAJI KARYAWAN</h3>
            <p>Periode: {format(currentDate, 'MMMM yyyy', { locale: id })}</p>
          </div>

          <div className="slip-info">
            <span>Nama Lengkap</span>
            <span>: Abib Raifmuaffah Ihwan</span>
            
            <span>Departemen</span>
            <span>: Produksi</span>
            
            <span>Divisi</span>
            <span>: Asam Sulfat</span>
            
            <span>Jabatan</span>
            <span>: Operator Konversi</span>
          </div>

          <div className="slip-details">
            <h4>RINCIAN PENGHASILAN</h4>
            
            <div className="detail-row">
              <span>Gaji Pokok</span>
              <span>Rp {baseSalary.toLocaleString('id-ID')}</span>
            </div>
            
            <div className="detail-row">
              <span>Upah Lembur ({totalOvertimeHours} Jam)</span>
              <span>Rp {totalOvertimePay.toLocaleString('id-ID')}</span>
            </div>
            
            <div className="detail-total">
              <span>TOTAL PENERIMAAN</span>
              <span>Rp {totalSalary.toLocaleString('id-ID')}</span>
            </div>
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
              <span className="stat-label">Total Upah Lembur</span>
              <span className="stat-value text-danger">Rp {totalOvertimePay.toLocaleString('id-ID')}</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Gaji Pokok</span>
              <span className="stat-value text-secondary">Rp {baseSalary.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <button className="btn-primary btn-download-large" onClick={handleDownload}>
            <Download size={22} />
            Download Slip Gaji (PDF)
          </button>
          
          <div className="glass-panel" style={{ marginTop: '1rem', padding: '1rem', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', color: 'var(--secondary)', marginBottom: '0.5rem' }}>
              <FileCheck size={18} />
              <span style={{ fontWeight: 600 }}>Info Perhitungan</span>
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>
              Upah lembur dihitung berdasarkan standar baku pemerintah:
              <br/>(Gaji Pokok / 173) per jam lembur.
              <br/><br/>
              <b>Tarif per jam:</b> Rp {overtimeRate.toLocaleString('id-ID')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonitoringGaji;
