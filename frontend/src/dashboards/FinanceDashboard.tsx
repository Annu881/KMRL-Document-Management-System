import React, { useState } from 'react'
import type { User } from '../hooks/useAuth'
import CollapsibleSidebar from '../components/CollapsibleSidebar'
import { ChatUI } from '../components/ChatUI'
import { DocumentHistory } from '../components/DocumentHistory'
import { DocumentUpload } from '../components/DocumentUpload'
import { DocumentManager } from '../components/DocumentManager'
import { DocumentViewer } from '../components/DocumentViewer'
import { CreateEventModal } from '../components/CreateEventModal'
import { GenericModuleView } from '../components/GenericModuleView'

interface FinanceDashboardProps {
  currentUser: User | null
}

const FinanceDashboard: React.FC<FinanceDashboardProps> = ({ currentUser }) => {
  const [activeModule, setActiveModule] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [documents, setDocuments] = useState<{ id: string; name: string; type: string; date: string }[]>([])
  const [viewerDocument, setViewerDocument] = useState<{ id: string; name: string; type: string } | null>(null)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<{
    id: string;
    name: string;
    history: Array<{
      id: string;
      action: string;
      user: string;
      timestamp: string;
      comment?: string;
    }>;
  } | null>(null)
  const [docHistoryOpen, setDocHistoryOpen] = useState(false)
  const [isEventModalOpen, setIsEventModalOpen] = useState(false)

  // Load documents from backend
  React.useEffect(() => {
    async function fetchDocuments() {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5001'}/api/documents`);
        const data = await res.json();
        if (res.ok && Array.isArray(data.documents)) {
          setDocuments(data.documents.map((doc: any) => ({
            id: doc.filename,
            name: doc.filename,
            type: doc.file_type,
            date: doc.upload_date ? doc.upload_date.split('T')[0] : '',
          })));
        }
      } catch (err) {
        // Optionally handle error
      }
    }
    fetchDocuments();
  }, []);

  const modules = [
    { id: 'overview', name: 'Overview', icon: 'bx-bar-chart-alt-2' },
    { id: 'budgets', name: 'Budget Management', icon: 'bx-dollar-circle' },
    { id: 'invoices', name: 'Invoices', icon: 'bx-receipt' },
    { id: 'expenses', name: 'Expenses', icon: 'bx-credit-card' },
    { id: 'reports', name: 'Financial Reports', icon: 'bx-trending-up' },
    { id: 'documents', name: 'Document Management', icon: 'bx-file' }
  ]

  const handleModuleChange = (moduleId: string) => {
    setActiveModule(moduleId);
    if (chatOpen) {
      setChatOpen(false);
    }
  }

  const recentDocuments = [
    { id: 1, name: 'Monthly Budget Report', status: 'Under Review', date: '2024-01-15' },
    { id: 2, name: 'Vendor Invoice #INV-001', status: 'Approved', date: '2024-01-14' },
    { id: 3, name: 'Expense Claim Form', status: 'Draft', date: '2024-01-13' },
    { id: 4, name: 'Financial Audit Report', status: 'Pending', date: '2024-01-12' }
  ]

  const financeStats = [
    { title: 'Monthly Budget', value: '₹50L', color: 'bg-olive-600', icon: 'bx-wallet' },
    { title: 'Pending Invoices', value: '8', color: 'bg-olive-600', icon: 'bx-receipt' },
    { title: 'Approved Expenses', value: '₹12L', color: 'bg-olive-600', icon: 'bx-credit-card' },
    { title: 'Cost Savings', value: '₹3L', color: 'bg-olive-600', icon: 'bx-trending-up' }
  ]

  const renderModuleContent = () => {
    switch (activeModule) {
      case 'overview':
        return (
          <div className="p-6 bg-olive-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
              <h1 className="text-3xl font-bold text-olive-800" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>Dashboard Overview</h1>
              <button 
                onClick={() => setIsEventModalOpen(true)}
                className="bg-olive-600 hover:bg-olive-700 text-white px-4 py-2 font-medium transition-colors duration-200 flex items-center rounded-lg" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                <i className="bx bx-plus mr-2"></i>
                CREATE EVENT
              </button>
            </div>

            {/* Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {financeStats.map((stat, index) => (
                <div key={index} className={`${stat.color} p-6 text-white relative overflow-hidden rounded-xl`} style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                  <div className="relative z-10">
                    <div className="text-3xl font-semibold mb-2">{stat.value}</div>
                    <div className="text-olive-100 font-normal mb-1">{stat.title}</div>
                    <div className="text-olive-200 text-sm">+2% from last month</div>
                  </div>
                  <div className="absolute top-4 right-4 opacity-30">
                    <i className={`bx ${stat.icon} text-4xl`}></i>
                  </div>
                </div>
              ))}
            </div>

            {/* Recent Documents */}
            <div className="bg-white shadow-sm border border-olive-200 rounded-xl overflow-hidden">
              <div className="p-6 border-b border-olive-100">
                <h3 className="text-xl font-semibold text-olive-800">Recent Financial Documents</h3>
              </div>
              <div className="p-6">
                <div className="overflow-x-auto">
                  <table className="w-full table-auto">
                    <thead>
                      <tr className="border-b border-olive-100">
                        <th className="text-left py-2 text-olive-700">Document Name</th>
                        <th className="text-left py-2 text-olive-700">Status</th>
                        <th className="text-left py-2 text-olive-700">Date</th>
                        <th className="text-left py-2 text-olive-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentDocuments.map((doc) => (
                        <tr key={doc.id} className="border-b border-olive-50 hover:bg-olive-50">
                          <td className="py-3 text-olive-800">{doc.name}</td>
                          <td className="py-3">
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              doc.status === 'Approved' ? 'bg-olive-100 text-olive-800' :
                              doc.status === 'Under Review' ? 'bg-olive-200 text-olive-900' :
                              doc.status === 'Draft' ? 'bg-olive-50 text-olive-700' :
                              'bg-olive-100 text-olive-800'
                            }`}>
                              {doc.status}
                            </span>
                          </td>
                          <td className="py-3 text-olive-600">{doc.date}</td>
                          <td className="py-3">
                            <button className="text-olive-600 hover:text-olive-800 text-sm font-medium">View</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )
      case 'budgets':
        return (
          <GenericModuleView 
            moduleName="Budget Management" 
            stats={[
              { label: 'Total Allocated', value: '₹120Cr', icon: 'bx-wallet' },
              { label: 'Budget Utilized', value: '68%', trend: 'On Track', trendUp: true, icon: 'bx-pie-chart-alt' },
              { label: 'Remaining', value: '₹38.4Cr', icon: 'bx-money' },
              { label: 'Approvals Pending', value: '5', trend: '-2', trendUp: true, icon: 'bx-time' }
            ]}
            tableHeaders={['Department', 'Allocated', 'Spent', 'Variance', 'Status']}
            tableData={[
              ['Maintenance', '₹45Cr', '₹32Cr', '-₹13Cr', 'On Track'],
              ['Operations', '₹35Cr', '₹28Cr', '-₹7Cr', 'On Track'],
              ['Engineering', '₹25Cr', '₹26Cr', '+₹1Cr', 'Over Budget'],
              ['HR & Admin', '₹10Cr', '₹6Cr', '-₹4Cr', 'Under Budget'],
              ['Marketing', '₹5Cr', '₹2Cr', '-₹3Cr', 'Under Budget']
            ]}
          />
        )
      case 'invoices':
        return (
          <GenericModuleView 
            moduleName="Invoice Management" 
            stats={[
              { label: 'Pending Payment', value: '₹4.2Cr', trend: '+12%', trendUp: false, icon: 'bx-receipt' },
              { label: 'Invoices Paid', value: '142', trend: '+5', trendUp: true, icon: 'bx-check-double' },
              { label: 'Overdue', value: '3', trend: '-1', trendUp: true, icon: 'bx-error' },
              { label: 'Avg Processing', value: '4.2 Days', icon: 'bx-timer' }
            ]}
            tableHeaders={['Invoice #', 'Vendor', 'Amount', 'Due Date', 'Status']}
            tableData={[
              ['INV-2024-001', 'TechCorp Solutions', '₹12,50,000', 'Jan 20, 2024', 'Pending'],
              ['INV-2024-002', 'BuildRight Infra', '₹45,00,000', 'Jan 18, 2024', 'Overdue'],
              ['INV-2024-003', 'Metro Supplies', '₹8,75,000', 'Jan 25, 2024', 'Processing'],
              ['INV-2023-142', 'Global Systems', '₹3,20,000', 'Jan 10, 2024', 'Paid'],
              ['INV-2024-005', 'CleanCo', '₹1,50,000', 'Jan 22, 2024', 'Pending']
            ]}
          />
        )
      case 'expenses':
        return (
          <GenericModuleView 
            moduleName="Expense Management" 
            stats={[
              { label: 'Total Expenses YTD', value: '₹14.5Cr', icon: 'bx-credit-card' },
              { label: 'Uncategorized', value: '₹2.1L', icon: 'bx-question-mark' },
              { label: 'Reimbursements', value: '45', trend: 'Pending', trendUp: false, icon: 'bx-money-withdraw' },
              { label: 'Travel Spend', value: '₹12.4L', trend: '-10%', trendUp: true, icon: 'bx-car' }
            ]}
            tableHeaders={['Expense ID', 'Category', 'Submitted By', 'Amount', 'Status']}
            tableData={[
              ['EXP-1042', 'Travel', 'R. Sharma', '₹45,000', 'Approved'],
              ['EXP-1043', 'Office Supplies', 'A. Gupta', '₹12,500', 'Pending'],
              ['EXP-1044', 'Equipment', 'S. Kumar', '₹2,40,000', 'Processing'],
              ['EXP-1045', 'Training', 'P. Singh', '₹75,000', 'Approved'],
              ['EXP-1046', 'Travel', 'M. Reddy', '₹32,000', 'Rejected']
            ]}
          />
        )
      case 'reports':
        return (
          <GenericModuleView 
            moduleName="Financial Reports" 
            stats={[
              { label: 'Monthly Revenue', value: '₹8.4Cr', trend: '+4%', trendUp: true, icon: 'bx-line-chart' },
              { label: 'Profit Margin', value: '18%', trend: '+1.5%', trendUp: true, icon: 'bx-trending-up' },
              { label: 'Operating Costs', value: '₹4.2Cr', trend: '-2%', trendUp: true, icon: 'bx-buildings' },
              { label: 'Capital Expenditure', value: '₹12.5Cr', icon: 'bx-building-house' }
            ]}
            tableHeaders={['Report Name', 'Period', 'Generated By', 'Format', 'Action']}
            tableData={[
              ['Q4 Financial Summary', 'Q4 2023', 'System Auto', 'PDF', 'Download'],
              ['Monthly P&L', 'Dec 2023', 'Finance Dept', 'Excel', 'View'],
              ['Budget Variance', 'YTD 2024', 'Admin User', 'PDF', 'Download'],
              ['Cash Flow Statement', 'Dec 2023', 'System Auto', 'PDF', 'View'],
              ['Audit Trail Log', 'Last 30 Days', 'Compliance', 'Excel', 'Download']
            ]}
          />
        )
      case 'documents':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-olive-800 mb-4">Document Upload</h3>
              <DocumentUpload
                onUploadSuccess={(filename, chunks) => {
                  setNotification({
                    type: 'success',
                    message: `Successfully uploaded ${filename} (${chunks} chunks created)`
                  });
                  // Clear notification after 5 seconds
                  setTimeout(() => setNotification(null), 5000);
                }}
                onUploadError={(error) => {
                  setNotification({
                    type: 'error',
                    message: error
                  });
                  // Clear notification after 5 seconds
                  setTimeout(() => setNotification(null), 5000);
                }}
              />
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6">
              <DocumentManager
                onRefresh={() => {
                  setNotification({
                    type: 'success',
                    message: 'Documents refreshed successfully'
                  });
                  setTimeout(() => setNotification(null), 3000);
                }}
              />
            </div>
          </div>
        )
      default:
        return <div>Select a module to view content</div>
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-olive-50 to-beige-50">
      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 bg-white shadow-sm z-10 h-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center">
          <h1 className="text-xl font-bold text-gray-900">Finance Dashboard</h1>
          <p className="text-gray-600 ml-4">Welcome back, {currentUser?.fullName}</p>
        </div>
      </header>

      {/* Sidebar with adjusted position */}
      <CollapsibleSidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        modules={modules}
        activeModule={activeModule}
        onModuleChange={handleModuleChange}
        className="fixed top-16 left-0 h-[calc(100vh-4rem)] z-20"
        currentUser={{
          fullName: currentUser?.fullName || 'Guest User',
          role: currentUser?.role || 'Finance'
        }}
        recentDocuments={documents}
        onDocumentClick={(docId) => {
          const doc = documents.find(d => d.id === docId);
          if (doc) {
            setViewerDocument({
              id: doc.id,
              name: doc.name,
              type: doc.type
            });
            setViewerOpen(true);
          }
        }}
        onChatToggle={() => setChatOpen(!chatOpen)}
        isChatOpen={chatOpen}
        onProfileClick={() => setProfileOpen(true)}
      />

      {/* Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full relative flex flex-col items-center">
            <button
              className="absolute top-2 right-2 p-2 rounded-full hover:bg-gray-100"
              onClick={() => setProfileOpen(false)}
              aria-label="Close profile"
            >
              <i className="bx bx-x text-xl text-gray-500"></i>
            </button>
            <div className="w-16 h-16 rounded-full bg-olive-600 flex items-center justify-center text-white text-2xl mb-4">
              {currentUser?.fullName?.charAt(0) || 'F'}
            </div>
            <div className="text-xl font-bold text-olive-900 mb-6">{currentUser?.fullName || 'Finance User'}</div>
            <button
              className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-semibold text-base"
              onClick={() => {
                // Add your sign out logic here
                window.location.href = '/';
              }}
            >
              <i className="bx bx-log-out mr-2"></i>
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Notification */}
      {notification && (
        <div className={`fixed top-20 right-4 z-50 px-4 py-3 rounded-lg shadow-lg transition-all duration-300 ${
          notification.type === 'success' 
            ? 'bg-green-100 border border-green-300 text-green-800'
            : 'bg-red-100 border border-red-300 text-red-800'
        }`}>
          <div className="flex items-center space-x-2">
            <i className={`bx ${notification.type === 'success' ? 'bx-check-circle' : 'bx-error-circle'}`}></i>
            <span>{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              className="ml-2 text-current hover:text-opacity-70"
            >
              <i className="bx bx-x"></i>
            </button>
          </div>
        </div>
      )}

      {/* Main content with margins */}
      <div className={`min-h-screen pt-16 ${sidebarOpen ? 'ml-64' : 'ml-16'} transition-all duration-300`}>
        {chatOpen ? (
          /* Chat UI */
          <ChatUI
            isOpen={true}
            onClose={() => setChatOpen(false)}
            contextType="department"
            contextName="Finance Department Chat"
          />
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {renderModuleContent()}
          </div>
        )}
      </div>

      {/* Document History */}
      {selectedDoc && (
        <DocumentHistory
          isOpen={docHistoryOpen}
          onClose={() => {
            setDocHistoryOpen(false);
            setSelectedDoc(null);
          }}
          document={selectedDoc}
        />
      )}

      {/* Document Viewer */}
      <DocumentViewer
        isOpen={viewerOpen}
        onClose={() => {
          setViewerOpen(false);
          setViewerDocument(null);
        }}
        document={viewerDocument}
      />

      <CreateEventModal
        isOpen={isEventModalOpen}
        onClose={() => setIsEventModalOpen(false)}
        onSubmit={() => {
          setNotification({ type: 'success', message: 'Event created successfully!' });
          setTimeout(() => setNotification(null), 3000);
        }}
      />
    </div>
  )
}

export default FinanceDashboard
