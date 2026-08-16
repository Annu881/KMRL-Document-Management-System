import React, { useState } from 'react'
import type { User } from '../hooks/useAuth'
import CollapsibleSidebar from '../components/CollapsibleSidebar'
import { ChatUI } from '../components/ChatUI'
import { DocumentHistory } from '../components/DocumentHistory'
import { DocumentUpload } from '../components/DocumentUpload'
import { DocumentManager } from '../components/DocumentManager'
import { DocumentViewer } from '../components/DocumentViewer'
import { AddEmployeeModal } from '../components/AddEmployeeModal'
import { GenericModuleView } from '../components/GenericModuleView'

interface HRDashboardProps {
  currentUser: User | null
}

const HRDashboard: React.FC<HRDashboardProps> = ({ currentUser }) => {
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
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false)
  const [employees, setEmployees] = useState<any[]>([])
  const [hrStats, setHrStats] = useState([
    { title: 'Total Employees', value: 450, color: 'bg-olive-600', icon: 'bx-group' },
    { title: 'Active Recruitments', value: 7, color: 'bg-olive-600', icon: 'bx-target-lock' },
    { title: 'Pending Reviews', value: 23, color: 'bg-olive-600', icon: 'bx-clipboard' },
    { title: 'Training Sessions', value: 5, color: 'bg-olive-600', icon: 'bx-book-reader' }
  ])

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
    { id: 'employees', name: 'Employee Management', icon: 'bx-group' },
    { id: 'recruitment', name: 'Recruitment', icon: 'bx-target-lock' },
    { id: 'performance', name: 'Performance', icon: 'bx-trending-up' },
    { id: 'policies', name: 'Policies & Compliance', icon: 'bx-clipboard' },
    { id: 'documents', name: 'Document Management', icon: 'bx-file' }
  ]

  const handleModuleChange = (moduleId: string) => {
    setActiveModule(moduleId);
    // Close chat when switching modules
    if (chatOpen) {
      setChatOpen(false);
    }
  };

  const renderModuleContent = () => {
    switch (activeModule) {
      case 'overview':
        return (
          <div className="p-6 bg-olive-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
              <h1 className="text-3xl font-bold text-olive-800">HR Overview</h1>
              <button 
                onClick={() => setIsEmployeeModalOpen(true)}
                className="bg-olive-600 hover:bg-olive-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center">
                <i className="bx bx-plus mr-2"></i>
                ADD EMPLOYEE
              </button>
            </div>

            {/* Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {hrStats.map((stat, index) => (
                <div key={index} className={`${stat.color} p-6 text-white relative overflow-hidden rounded-xl`} style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                  <div className="relative z-10">
                    <div className="text-3xl font-semibold mb-2">{stat.value}</div>
                    <div className="text-olive-100 font-normal mb-1">{stat.title}</div>
                    <div className="text-olive-200 text-sm">1 ending soon</div>
                  </div>
                  <div className="absolute top-4 right-4 opacity-30">
                    <i className={`bx ${stat.icon} text-4xl`}></i>
                  </div>
                </div>
              ))}
            </div>

            {/* Recently Added Employees */}
            {employees.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Recently Added Employees</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {employees.slice().reverse().slice(0, 5).map((emp, idx) => (
                        <tr key={idx}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{emp.fullName}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.department}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.role}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )
      case 'employees':
        return (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Employee Management</h3>
              <button 
                onClick={() => setIsEmployeeModalOpen(true)}
                className="bg-olive-600 hover:bg-olive-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center">
                <i className="bx bx-plus mr-2"></i>
                Add Employee
              </button>
            </div>
            
            {employees.length === 0 ? (
              <p className="text-gray-600 text-center py-8">No new employees added yet. Hardcoded data is maintained in the system.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {employees.map((emp, idx) => (
                      <tr key={idx}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{emp.fullName}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.department}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.role}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.email}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{emp.startDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
      case 'recruitment':
        return (
          <GenericModuleView 
            moduleName="Recruitment Management" 
            stats={[
              { label: 'Open Positions', value: '12', trend: '+3', trendUp: true, icon: 'bx-briefcase' },
              { label: 'Total Applicants', value: '345', trend: '+15%', trendUp: true, icon: 'bx-group' },
              { label: 'Interviews Scheduled', value: '24', icon: 'bx-calendar-event' },
              { label: 'Offers Accepted', value: '8', trend: 'Target Met', trendUp: true, icon: 'bx-check-shield' }
            ]}
            tableHeaders={['Candidate', 'Position', 'Stage', 'Applied Date', 'Action']}
            tableData={[
              ['Ananya S.', 'Senior Engineer', 'Final Interview', 'Jan 10, 2024', 'Schedule'],
              ['Rahul K.', 'Track Inspector', 'Offer Extended', 'Jan 12, 2024', 'Follow Up'],
              ['Neha P.', 'HR Executive', 'Screening', 'Jan 15, 2024', 'Review'],
              ['Vikram M.', 'Safety Officer', 'Technical Round', 'Jan 11, 2024', 'Feedback'],
              ['Priya D.', 'Train Operator', 'Screening', 'Jan 16, 2024', 'Review']
            ]}
          />
        )
      case 'performance':
        return (
          <GenericModuleView 
            moduleName="Performance Management" 
            stats={[
              { label: 'Reviews Completed', value: '85%', trend: '+5%', trendUp: true, icon: 'bx-check-double' },
              { label: 'Pending Appraisals', value: '42', icon: 'bx-time' },
              { label: 'Top Performers', value: '15%', icon: 'bx-star' },
              { label: 'Needs Improvement', value: '3%', trend: '-1%', trendUp: true, icon: 'bx-trending-down' }
            ]}
            tableHeaders={['Employee', 'Department', 'Manager', 'Review Status', 'Score']}
            tableData={[
              ['Amit R.', 'Engineering', 'Rajesh K.', 'Completed', '4.5 / 5'],
              ['Sunita M.', 'Operations', 'Sneha V.', 'Pending', '-'],
              ['Kiran P.', 'Finance', 'Arun D.', 'In Progress', '-'],
              ['Deepak S.', 'Maintenance', 'Vijay T.', 'Completed', '3.8 / 5'],
              ['Meera N.', 'HR', 'Anil B.', 'Completed', '4.8 / 5']
            ]}
          />
        )
      case 'policies':
        return (
          <GenericModuleView 
            moduleName="Policies & Compliance" 
            stats={[
              { label: 'Active Policies', value: '14', icon: 'bx-book' },
              { label: 'Compliance Rate', value: '98%', trend: 'Target Met', trendUp: true, icon: 'bx-shield-check' },
              { label: 'Pending Acknowledgements', value: '45', icon: 'bx-error' },
              { label: 'Recent Updates', value: '2', icon: 'bx-history' }
            ]}
            tableHeaders={['Policy Name', 'Category', 'Last Updated', 'Compliance', 'Action']}
            tableData={[
              ['Code of Conduct', 'General HR', 'Dec 01, 2023', '99%', 'View'],
              ['Leave Policy v2', 'Benefits', 'Jan 10, 2024', '85%', 'Send Reminder'],
              ['Safety Guidelines', 'Safety', 'Nov 15, 2023', '100%', 'View'],
              ['WFH Policy', 'General HR', 'Aug 20, 2023', '95%', 'Update'],
              ['IT Security Standards', 'IT', 'Jan 05, 2024', '90%', 'Send Reminder']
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-gray-900">HR Dashboard</h1>
            <p className="text-gray-600 ml-4">Welcome back, {currentUser?.fullName}</p>
          </div>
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
            role: currentUser?.role || 'HR'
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
              {currentUser?.fullName?.charAt(0) || 'H'}
            </div>
            <div className="text-xl font-bold text-olive-900 mb-6">{currentUser?.fullName || 'HR User'}</div>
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
          <ChatUI
            isOpen={true}
            onClose={() => setChatOpen(false)}
            contextType="department"
            contextName="HR Department Chat"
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

      <AddEmployeeModal
        isOpen={isEmployeeModalOpen}
        onClose={() => setIsEmployeeModalOpen(false)}
        onSubmit={(newEmployee) => {
          setEmployees([...employees, newEmployee]);
          setHrStats(prevStats => prevStats.map(stat => 
            stat.title === 'Total Employees' 
              ? { ...stat, value: stat.value + 1 }
              : stat
          ));
          setNotification({ type: 'success', message: 'Employee added successfully!' });
          setTimeout(() => setNotification(null), 3000);
        }}
      />
    </div>
  )
}

export default HRDashboard
