import React, { useState, useContext } from 'react';
import { AppDataContext } from '../context/AppDataContext';
import { generateWorkHoursPDF } from '../utils/pdfGenerator';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays 
} from 'date-fns';
import { id } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Download, FileText, Check } from 'lucide-react';
import './JamKerja.css';

const JamKerja = () => {
  const { workHours, updateWorkHour, deleteWorkHour } = useContext(AppDataContext);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [hoursInput, setHoursInput] = useState('');

  const renderHeader = () => {
    return (
      <div className="calendar-header">
        <div className="month-nav">
          <button className="btn-secondary" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
            <ChevronLeft size={20} />
          </button>
          <div className="month-title">
            {format(currentDate, 'MMMM yyyy', { locale: id })}
          </div>
          <button className="btn-secondary" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
            <ChevronRight size={20} />
          </button>
        </div>
        <button 
          className="btn-primary" 
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          onClick={() => generateWorkHoursPDF(currentDate.getMonth(), currentDate.getFullYear(), workHours)}
        >
          <Download size={18} />
          Download PDF
        </button>
      </div>
    );
  };

  const renderDays = () => {
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    return (
      <div className="calendar-grid" style={{ marginBottom: '0.5rem' }}>
        {days.map((day, i) => (
          <div key={i} className="calendar-day-header">{day}</div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const rows = [];
    let days = [];
    let day = startDate;
    let formattedDate = '';

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        formattedDate = format(day, 'd');
        const cloneDay = day;
        const dateStr = format(cloneDay, 'yyyy-MM-dd');
        const workInfo = workHours[dateStr];

        days.push(
          <div
            className={`calendar-cell ${!isSameMonth(day, monthStart) ? 'is-other-month' : ''} ${isSameDay(day, new Date()) ? 'is-today' : ''}`}
            key={day}
            onClick={() => onDateClick(cloneDay)}
          >
            <span className="cell-date">{formattedDate}</span>
            {workInfo && (
              <div className="work-info">
                <span className="badge badge-regular">Wajib: {workInfo.regularHours}j</span>
                {workInfo.overtimeHours > 0 && (
                  <span className="badge badge-overtime">Lembur: {workInfo.overtimeHours}j</span>
                )}
                <span style={{fontWeight: 600, marginTop: '0.25rem', color: 'var(--primary)'}}>Total: {workInfo.totalHours}j</span>
              </div>
            )}
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="calendar-grid" key={day} style={{ marginBottom: '0' }}>
          {days}
        </div>
      );
      days = [];
    }
    return <div>{rows}</div>;
  };

  const onDateClick = (day) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    setSelectedDate(day);
    if (workHours[dateStr]) {
      setHoursInput(workHours[dateStr].totalHours.toString());
    } else {
      setHoursInput('');
    }
    setShowModal(true);
  };

  const handleSaveHours = () => {
    if (selectedDate && hoursInput) {
      updateWorkHour(format(selectedDate, 'yyyy-MM-dd'), hoursInput);
    }
    setShowModal(false);
  };

  const handleDeleteHours = () => {
    if (selectedDate) {
      deleteWorkHour(format(selectedDate, 'yyyy-MM-dd'));
    }
    setShowModal(false);
  }

  return (
    <div className="jam-kerja">
      <div className="page-header">
        <h1 className="page-title">Rekap Jam Kerja</h1>
        <p className="page-subtitle">Pilih tanggal pada kalender untuk memasukkan jam kerja Anda (Wajib 8 jam/hari).</p>
      </div>

      {renderHeader()}
      {renderDays()}
      {renderCells()}

      {showModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
            <div className="modal-header">
              <h3>Input Jam Kerja</h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{marginBottom: '1rem', color: 'var(--text-secondary)'}}>
                Tanggal: {format(selectedDate, 'EEEE, dd MMMM yyyy', { locale: id })}
              </p>
              <div className="form-group">
                <label>Total Jam Kerja</label>
                <input 
                  type="number" 
                  value={hoursInput} 
                  onChange={(e) => setHoursInput(e.target.value)} 
                  placeholder="Contoh: 12"
                  autoFocus
                />
              </div>
              <div className="modal-actions">
                <button className="btn-primary" style={{flex: 1}} onClick={handleSaveHours}>Simpan</button>
                <button className="btn-danger" style={{flex: 1}} onClick={handleDeleteHours}>Hapus</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JamKerja;
