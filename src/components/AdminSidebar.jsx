const NAV_GROUPS = [
  {
    title: '概览',
    items: [{ id: 'dashboard', label: '考核总览' }]
  },
  {
    title: '考试管理',
    items: [
      { id: 'scores', label: '综合成绩' },
      { id: 'candidates', label: '考生管理' },
      { id: 'add', label: '添加考生' },
      { id: 'abnormal', label: '异常处理' },
      { id: 'records', label: '成绩记录' },
      { id: 'practical', label: '实操评分' },
      { id: 'transcripts', label: '成绩单' }
    ]
  },
  {
    title: '内容与监考',
    items: [
      { id: 'papers', label: '题库试卷' },
      { id: 'materials', label: '素材管理' },
      { id: 'announcements', label: '公告管理' },
      { id: 'proctor', label: '实时监考' }
    ]
  },
  {
    title: '系统',
    items: [
      { id: 'settings', label: '考试设置' },
      { id: 'cache', label: '清理缓存' },
      { id: 'logs', label: '操作日志' },
      { id: 'password', label: '修改密码' }
    ]
  }
];

const TAB_LABELS = Object.fromEntries(
  NAV_GROUPS.flatMap((g) => g.items.map((item) => [item.id, item.label]))
);

export function getAdminTabLabel(tabId) {
  return TAB_LABELS[tabId] || '管理后台';
}

export default function AdminSidebar({ activeTab, onChange, collapsed, onToggleCollapse }) {
  return (
    <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="admin-sidebar-head">
        {!collapsed && <span className="admin-sidebar-title">功能导航</span>}
        <button
          type="button"
          className="admin-sidebar-toggle"
          onClick={onToggleCollapse}
          aria-label={collapsed ? '展开导航' : '收起导航'}
          title={collapsed ? '展开导航' : '收起导航'}
        >
          {collapsed ? '»' : '«'}
        </button>
      </div>

      <nav className="admin-nav">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="admin-nav-group">
            {!collapsed && <div className="admin-nav-group-title">{group.title}</div>}
            <div className="admin-nav-items">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`admin-nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => onChange(item.id)}
                  title={collapsed ? item.label : undefined}
                >
                  {collapsed ? item.label.slice(0, 2) : item.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
