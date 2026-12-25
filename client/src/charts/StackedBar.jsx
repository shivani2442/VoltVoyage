import Chart from 'react-apexcharts';
const series = [
  { name: 'EV Hub', data: [18, 28, 15, 35, 12, 27, 20] },
  { name: 'Home', data: [40, 30, 42, 25, 38, 32, 45] },
  { name: 'Work', data: [10, 15, 8, 12, 16, 10, 5] },
];
const options = {
  chart: { type: 'bar', stacked: true, toolbar: { show: false }, background: 'transparent' },
  theme: { mode: 'dark' }, colors: ['#44DDA0', '#4477BB', '#DDAC44'],
  xaxis: { categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
  yaxis: { title: { text: 'Sample energy (kWh)' } },
  legend: { position: 'bottom' }, dataLabels: { enabled: false },
};
export default function StackedBar() {
  return <Chart options={options} series={series} type="bar" height={300} />;
}
