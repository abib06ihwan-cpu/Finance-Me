import React, { useContext, useState } from 'react';
import { AppDataContext } from '../context/AppDataContext';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { DollarSign, TrendingUp, TrendingDown, PiggyBank, Plus, Trash2 } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import './Dashboard.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const Dashboard = () => {
  const { baseSalary, overtimeRate, workHours, expenses, addExpense, deleteExpense } = useContext(AppDataContext);
  
  const [newExpense, setNewExpense] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    category: 'Makan',
    amount: '',
    description: ''
  });

  const generateChartData = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    const incomeData = new Array(12).fill(baseSalary);
    const expenseData = new Array(12).fill(0);

    // Calculate overtime income per month
    Object.keys(workHours).forEach(dateStr => {
      const date = new Date(dateStr);
      const monthIndex = date.getMonth();
      const { overtimeHours } = workHours[dateStr];
      incomeData[monthIndex] += overtimeHours * overtimeRate;
    });

    // Calculate expenses per month
    expenses.forEach(exp => {
      const date = new Date(exp.date);
      const monthIndex = date.getMonth();
      expenseData[monthIndex] += parseFloat(exp.amount) || 0;
    });

    return {
      labels: months,
      datasets: [
        {
          label: 'Pemasukan',
          data: incomeData,
          backgroundColor: 'rgba(16, 185, 129, 0.8)',
          borderRadius: 4,
        },
        {
          label: 'Pengeluaran',
          data: expenseData,
          backgroundColor: 'rgba(239, 68, 68, 0.8)',
          borderRadius: 4,
        }
      ]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#F8FAFC',
          font: { family: "'Outfit', sans-serif" }
        }
      },
    },
    scales: {
      y: {
        ticks: { color: '#94A3B8' },
        grid: { color: 'rgba(255, 255, 255, 0.1)' }
      },
      x: {
        ticks: { color: '#94A3B8' },
        grid: { display: false }
      }
    }
  };

  // Current month calculations
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  let currentMonthOvertimeIncome = 0;
  Object.keys(workHours).forEach(dateStr => {
    const d = new Date(dateStr);
    if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
      currentMonthOvertimeIncome += workHours[dateStr].overtimeHours * overtimeRate;
    }
  });

  const totalIncome = baseSalary + currentMonthOvertimeIncome;
  
  const currentMonthExpenses = expenses
    .filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

  const remainingBalance = totalIncome - currentMonthExpenses;

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!newExpense.amount || !newExpense.category) return;
    addExpense(newExpense);
    setNewExpense({ ...newExpense, amount: '', description: '' });
  };

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Ringkasan keuangan Anda bulan ini: {format(currentDate, 'MMMM yyyy', { locale: id })}</p>
      </div>

      <div className="summary-cards">
        <div className="glass-panel card">
          <div className="card-title">
            <DollarSign size={18} className="text-secondary" />
            Total Pemasukan (Gaji)
          </div>
          <div className="card-amount text-positive">
            Rp {totalIncome.toLocaleString('id-ID')}
          </div>
          <p className="text-secondary" style={{fontSize: '0.8rem', marginTop: '0.25rem'}}>
            Termasuk Gaji Pokok & Lembur
          </p>
        </div>

        <div className="glass-panel card">
          <div className="card-title">
            <TrendingDown size={18} className="text-danger" />
            Total Pengeluaran
          </div>
          <div className="card-amount text-negative">
            Rp {currentMonthExpenses.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="glass-panel card">
          <div className="card-title">
            <PiggyBank size={18} className="text-primary" />
            Sisa Saldo
          </div>
          <div className="card-amount text-gradient">
            Rp {remainingBalance.toLocaleString('id-ID')}
          </div>
        </div>
      </div>

      <div className="content-grid">
        <div className="glass-panel chart-section">
          <h3>Grafik Keuangan Tahun {currentYear}</h3>
          <div className="chart-container">
            <Bar data={generateChartData()} options={chartOptions} />
          </div>
        </div>

        <div className="glass-panel expenses-section">
          <h3>Catat Pengeluaran</h3>
          <form className="expense-form" onSubmit={handleAddExpense}>
            <div className="form-group">
              <label>Tanggal</label>
              <input 
                type="date" 
                value={newExpense.date}
                onChange={e => setNewExpense({...newExpense, date: e.target.value})}
                required
              />
            </div>
            <div className="form-group">
              <label>Kategori</label>
              <select 
                value={newExpense.category}
                onChange={e => setNewExpense({...newExpense, category: e.target.value})}
              >
                <option value="Makan">Makan</option>
                <option value="Keluarga">Keluarga</option>
                <option value="Tabungan">Tabungan</option>
                <option value="Nongkrong">Nongkrong</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div className="form-group">
              <label>Jumlah (Rp)</label>
              <input 
                type="number" 
                value={newExpense.amount}
                onChange={e => setNewExpense({...newExpense, amount: e.target.value})}
                placeholder="Contoh: 50000"
                required
              />
            </div>
            <div className="form-group">
              <label>Keterangan</label>
              <input 
                type="text" 
                value={newExpense.description}
                onChange={e => setNewExpense({...newExpense, description: e.target.value})}
                placeholder="Makan siang..."
              />
            </div>
            <button type="submit" className="btn-primary" style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem'}}>
              <Plus size={18} /> Tambah Pengeluaran
            </button>
          </form>

          <h4 style={{marginTop: '1.5rem'}}>Pengeluaran Terakhir</h4>
          <div className="expense-list">
            {expenses.slice().reverse().slice(0, 5).map(exp => (
              <div key={exp.id} className="expense-item">
                <div className="expense-item-info">
                  <span className="expense-category">{exp.category}</span>
                  <span className="expense-date">{format(new Date(exp.date), 'dd MMM yyyy', { locale: id })} - {exp.description}</span>
                </div>
                <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
                  <span className="text-negative">Rp {parseFloat(exp.amount).toLocaleString('id-ID')}</span>
                  <button onClick={() => deleteExpense(exp.id)} style={{background: 'none', padding: '0.25rem', color: 'var(--text-secondary)'}}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
            {expenses.length === 0 && (
              <p className="text-secondary" style={{fontSize: '0.875rem', textAlign: 'center'}}>Belum ada pengeluaran dicatat.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
