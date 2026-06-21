import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#eef3f8',
          padding: 24,
          fontFamily: 'Microsoft YaHei, sans-serif'
        }}>
          <div style={{
            background: '#fff',
            border: '1px solid #e4e8ed',
            borderRadius: 8,
            padding: 32,
            maxWidth: 480,
            textAlign: 'center'
          }}>
            <h2 style={{ color: '#cf1322', marginBottom: 12 }}>页面加载出错</h2>
            <p style={{ color: '#666', fontSize: 14, marginBottom: 20 }}>
              {this.state.error?.message || '未知错误'}
            </p>
            <button
              type="button"
              onClick={() => window.location.href = '/'}
              style={{
                padding: '10px 24px',
                background: '#1a6fc4',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 14
              }}
            >
              返回首页
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
