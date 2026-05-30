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
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import './JamKerja.css';

const JamKerja = () => {
  const { workHours, updateWorkHour, deleteWorkHour, holidays, OVERTIME_BASE_RATE } = useContext(AppDataContext);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  // Modal form states
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('15:00');
  const [totalHours, setTotalHours] = useState('7');
  const [isManualHoliday, setIsManualHoliday] = useState(false);
  const [holidayNameInput, setHolidayNameInput] = useState('');
  const [jadwal, setJadwal] = useState('Reguler');

  // Helper to calculate hours between times
  const calculateHoursDiff = (start, end) => {
    if (!start || !end) return 0;
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    
    let diffMs = (new Date(2000, 0, 1, endH, endM) - new Date(2000, 0, 1, startH, startM));
    if (diffMs < 0) {
      diffMs += 24 * 60 * 60 * 1000; // supports overnight shift
    }
    
    return Number((diffMs / (1000 * 60 * 60)).toFixed(2));
  };

  const handleStartTimeChange = (val) => {
    setStartTime(val);
    const diff = calculateHoursDiff(val, endTime);
    setTotalHours(diff > 0 ? diff.toString() : '');
  };

  const handleEndTimeChange = (val) => {
    setEndTime(val);
    const diff = calculateHoursDiff(startTime, val);
    setTotalHours(diff > 0 ? diff.toString() : '');
  };

  // Live calculation preview
  const getLivePreview = () => {
    if (!selectedDate || !totalHours) return null;
    const tHours = parseFloat(totalHours) || 0;
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const isSunday = selectedDate.getDay() === 0;
    const isSaturday = selectedDate.getDay() === 6;
    const apiHoliday = holidays[dateStr];
    
    const isHoliday = isSunday || !!apiHoliday || !!isManualHoliday;
    
    let regular = 0;
    let overtime = 0;
    let index = 0;
    let pay = 0;
    let typeText = 'Hari Kerja Biasa';
    
    if (isHoliday) {
      typeText = 'Hari Libur / Tanggal Merah (SPL)';
      regular = 0;
      overtime = tHours;
      if (tHours > 0) {
        if (tHours <= 7) {
          index = tHours * 2.0;
        } else if (tHours === 8) {
          index = 17.0;
        } else {
          index = 17.0 + (tHours - 8) * 4.0;
        }
        pay = Math.round(index * OVERTIME_BASE_RATE);
      }
    } else if (isSaturday) {
      typeText = 'Hari Sabtu';
      regular = 0;
      if (tHours > 0) {
        if (tHours === 12) {
          overtime = 4;
          index = 7.5;
          pay = 203237;
        } else {
          overtime = 3;
          index = 5.5;
          pay = 149040;
        }
      }
    } else {
      typeText = 'Hari Kerja Biasa (Wajib 7 Jam)';
      regular = Math.min(tHours, 7);
      overtime = Math.max(tHours - 7, 0);
      if (overtime > 0) {
        if (overtime <= 1) {
          index = overtime * 1.5;
        } else {
          index = 1.5 + (overtime - 1) * 2.0;
        }
        pay = Math.round(index * OVERTIME_BASE_RATE);
      }
    }
    
    return {
      regular,
      overtime,
      index,
      pay,
      typeText
    };
  };

  const preview = getLivePreview();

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
          <div key={i} className={`calendar-day-header ${i === 0 ? 'text-danger' : ''}`}>{day}</div>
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
        
        const isSunday = cloneDay.getDay() === 0;
        const isSaturday = cloneDay.getDay() === 6;
        const apiHoliday = holidays[dateStr];
        
        const isHoliday = isSunday || !!apiHoliday || (workInfo && workInfo.isHoliday);
        const nameOfHoliday = apiHoliday ? apiHoliday.name : (isSunday ? 'Hari Minggu' : (workInfo && workInfo.holidayName ? workInfo.holidayName : ''));

        days.push(
          <div
            className={`calendar-cell ${!isSameMonth(day, monthStart) ? 'is-other-month' : ''} ${isSameDay(day, new Date()) ? 'is-today' : ''} ${isHoliday ? 'is-holiday' : ''} ${isSaturday ? 'is-saturday' : ''}`}
            key={day}
            onClick={() => onDateClick(cloneDay)}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span className="cell-date">{formattedDate}</span>
            </div>
            {isHoliday && nameOfHoliday && (
              <span className="holiday-name-label" title={nameOfHoliday}>{nameOfHoliday}</span>
            )}
            {workInfo && (
              <div className="work-info">
                {workInfo.startTime && workInfo.endTime && (
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    {workInfo.startTime} - {workInfo.endTime}
                  </span>
                )}
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.2rem', margin: '0.1rem 0' }}>
                  <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '0.65rem', padding: '0.05rem 0.25rem' }}>
                    {workInfo.jadwal || 'Reguler'}
                  </span>
                  {workInfo.dayType === 'holiday' ? (
                    <span className="badge badge-holiday">SPL: {workInfo.overtimeHours}j</span>
                  ) : workInfo.dayType === 'saturday' ? (
                    <span className="badge badge-saturday">Sabtu: {workInfo.overtimeHours}j</span>
                  ) : (
                    <>
                      {workInfo.overtimeHours > 0 && (
                        <span className="badge badge-overtime">+{workInfo.overtimeHours}j</span>
                      )}
                    </>
                  )}
                </div>
                
                <span style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '0.75rem' }}>
                  Upah: Rp {workInfo.overtimePay ? workInfo.overtimePay.toLocaleString('id-ID') : '0'}
                </span>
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
    
    const isSunday = day.getDay() === 0;
    const isSaturday = day.getDay() === 6;
    const apiHoliday = holidays[dateStr];
    
    const defaultJadwal = isSunday || !!apiHoliday ? 'HLM' : isSaturday ? 'HLS' : 'Reguler';
    
    if (workHours[dateStr]) {
      const data = workHours[dateStr];
      setStartTime(data.startTime || '08:00');
      setEndTime(data.endTime || '15:00');
      setTotalHours(data.totalHours ? data.totalHours.toString() : '');
      setIsManualHoliday(!!data.isManualHoliday);
      setHolidayNameInput(data.holidayName || (apiHoliday ? apiHoliday.name : (isSunday ? 'Hari Minggu' : '')));
      setJadwal(data.jadwal || defaultJadwal);
    } else {
      setStartTime('08:00');
      setEndTime('15:00'); // Default to 7 hours
      setTotalHours('7');
      setIsManualHoliday(false);
      setHolidayNameInput(apiHoliday ? apiHoliday.name : (isSunday ? 'Hari Minggu' : ''));
      setJadwal(defaultJadwal);
    }
    setShowModal(true);
  };

  const handleSaveHours = () => {
    if (selectedDate && totalHours) {
      updateWorkHour(format(selectedDate, 'yyyy-MM-dd'), {
        startTime,
        endTime,
        totalHours,
        isManualHoliday,
        holidayName: holidayNameInput,
        jadwal
      });
    }
    setShowModal(false);
  };

  const handleDeleteHours = () => {
    if (selectedDate) {
      deleteWorkHour(format(selectedDate, 'yyyy-MM-dd'));
    }
    setShowModal(false);
  };

  return (
    <div className="jam-kerja">
      <div className="page-header">
        <h1 className="page-title">Rekap Jam Kerja</h1>
        <p className="page-subtitle">
          Pilih tanggal pada kalender untuk memasukkan jam kerja Anda (Sistem wajib 7 jam, selebihnya dihitung lembur).
        </p>
      </div>

      {renderHeader()}
      {renderDays()}
      {renderCells()}

      {showModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h3>Input Jam Kerja</h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Tanggal: <strong>{format(selectedDate, 'EEEE, dd MMMM yyyy', { locale: id })}</strong>
              </p>
              
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                  <label style={{ fontSize: '0.85rem', marginBottom: '0.25rem', display: 'block' }}>Jam Mulai</label>
                  <input 
                    type="time" 
                    value={startTime} 
                    onChange={(e) => handleStartTimeChange(e.target.value)} 
                    style={{ width: '100%' }}
                  />
                </div>
                
                <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                  <label style={{ fontSize: '0.85rem', marginBottom: '0.25rem', display: 'block' }}>Jam Selesai</label>
                  <input 
                    type="time" 
                    value={endTime} 
                    onChange={(e) => handleEndTimeChange(e.target.value)} 
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.85rem', marginBottom: '0.25rem', display: 'block' }}>Total Jam Kerja</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={totalHours} 
                  onChange={(e) => setTotalHours(e.target.value)} 
                  placeholder="Contoh: 7"
                  style={{ width: '100%' }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '0.85rem', marginBottom: '0.25rem', display: 'block' }}>Jadwal / Shift Kerja</label>
                <select 
                  value={jadwal} 
                  onChange={(e) => {
                    setJadwal(e.target.value);
                    if (e.target.value === 'HLS') {
                      // Saturday default
                    } else if (e.target.value === 'HLM') {
                      setIsManualHoliday(true);
                    }
                  }}
                  style={{ width: '100%' }}
                >
                  <option value="Reguler">Reguler (Kerja Biasa)</option>
                  <option value="Shift Pagi">Shift Pagi</option>
                  <option value="Shift Malam">Shift Malam (Insentif Malam +Rp 25.000)</option>
                  <option value="Off">Off (Libur)</option>
                  <option value="HLS">HLS (Hari Libur Sabtu)</option>
                  <option value="HLM">HLM (Hari Libur Minggu / Nasional)</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <input 
                  type="checkbox" 
                  id="manual-holiday-checkbox"
                  checked={isManualHoliday}
                  onChange={(e) => {
                    setIsManualHoliday(e.target.checked);
                    if (e.target.checked && !holidayNameInput) {
                      setHolidayNameInput('Hari Libur Nasional / SPL');
                    }
                  }}
                  style={{ width: 'auto' }}
                />
                <label htmlFor="manual-holiday-checkbox" style={{ fontSize: '0.85rem', cursor: 'pointer' }}>
                  Hari Libur / Tanggal Merah (SPL)
                </label>
              </div>

              {isManualHoliday && (
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.85rem', marginBottom: '0.25rem', display: 'block' }}>Nama Hari Libur</label>
                  <input 
                    type="text" 
                    value={holidayNameInput} 
                    onChange={(e) => setHolidayNameInput(e.target.value)} 
                    placeholder="Contoh: Libur Keagamaan"
                    style={{ width: '100%' }}
                  />
                </div>
              )}

              {preview && (
                <div className="calculation-preview">
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem', color: 'var(--primary)' }}>
                    Rincian Perhitungan (Live)
                  </div>
                  <div className="calc-row">
                    <span>Sistem Kerja:</span>
                    <span style={{ fontWeight: 500 }}>{preview.typeText}</span>
                  </div>
                  <div className="calc-row">
                    <span>Jadwal Terpilih:</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{jadwal}</span>
                  </div>
                  {jadwal === 'Shift Malam' && (
                    <div className="calc-row" style={{ color: 'var(--secondary)' }}>
                      <span>Insentif Malam:</span>
                      <span>+Rp 25.000</span>
                    </div>
                  )}
                  <div className="calc-row">
                    <span>Jam Wajib:</span>
                    <span>{preview.regular} Jam</span>
                  </div>
                  <div className="calc-row">
                    <span>Jam Lembur:</span>
                    <span>{preview.overtime} Jam</span>
                  </div>
                  <div className="calc-row">
                    <span>Indeks Lembur:</span>
                    <span style={{ fontWeight: 500, color: 'var(--warning)' }}>{preview.index.toFixed(1)}</span>
                  </div>
                  <div className="calc-row calc-row-total">
                    <span>Upah Lembur:</span>
                    <span style={{ color: 'var(--secondary)', fontSize: '1rem' }}>
                      Rp {preview.pay.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              )}

              <div className="modal-actions" style={{ marginTop: '1.5rem' }}>
                <button className="btn-primary" style={{ flex: 1 }} onClick={handleSaveHours}>Simpan</button>
                <button className="btn-danger" style={{ flex: 1 }} onClick={handleDeleteHours}>Hapus</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JamKerja;
