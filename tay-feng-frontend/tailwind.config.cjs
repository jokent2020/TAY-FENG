module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        'accent-gold': '#FFD700',
        'success-color': '#4CAF50',
        'danger-color': '#F44336',
        'text-primary': '#FFFFFF',
        'text-muted': '#BBBBBB',
        'border-light': '#444444',
        'success-glow': 'rgba(76, 175, 80, 0.5)'
      },
      spacing: {
        '4': '1rem',
        '8': '2rem'
      }
    }
  },
  plugins: []
};
