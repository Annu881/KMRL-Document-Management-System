import React from 'react';

export interface GenericModuleProps {
  moduleName: string;
  description?: string;
  stats: Array<{
    label: string;
    value: string | number;
    trend?: string;
    trendUp?: boolean;
    icon: string;
  }>;
  chartData?: Array<{ label: string; value: number }>;
  tableHeaders: string[];
  tableData: Array<Array<string | React.ReactNode>>;
}

export const GenericModuleView: React.FC<GenericModuleProps> = ({
  moduleName,
  description,
  stats,
  chartData = [
    { label: 'Jan', value: 40 },
    { label: 'Feb', value: 65 },
    { label: 'Mar', value: 85 },
    { label: 'Apr', value: 55 },
    { label: 'May', value: 90 },
    { label: 'Jun', value: 75 },
  ],
  tableHeaders,
  tableData,
}) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-olive-100 p-8 h-full min-h-[600px] flex flex-col relative overflow-hidden">
      {/* Header section */}
      <div className="flex justify-between items-center mb-8 pb-6 border-b border-gray-100">
        <div>
          <h2 className="text-2xl font-bold text-olive-800 mb-2">{moduleName}</h2>
          <p className="text-gray-500">{description || `Overview and management for ${moduleName}.`}</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center">
            <i className="bx bx-filter-alt mr-2"></i>
            Filter
          </button>
          <button className="bg-olive-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-olive-700 transition-colors flex items-center">
            <i className="bx bx-export mr-2"></i>
            Export
          </button>
        </div>
      </div>

      {/* Main content area */}
      <div className="flex-1 space-y-8">
        
        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <div key={i} className="bg-olive-50/50 rounded-xl p-6 border border-olive-100/50 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <span className="text-sm font-medium text-olive-700">{stat.label}</span>
                <div className="w-10 h-10 bg-olive-100 rounded-full flex items-center justify-center text-olive-600">
                  <i className={`bx ${stat.icon} text-xl`}></i>
                </div>
              </div>
              <div className="flex items-end justify-between">
                <div className="text-3xl font-bold text-olive-900">{stat.value}</div>
                {stat.trend && (
                  <div className={`flex items-center text-sm font-medium ${stat.trendUp ? 'text-green-600' : 'text-red-500'}`}>
                    <i className={`bx ${stat.trendUp ? 'bx-trending-up' : 'bx-trending-down'} mr-1`}></i>
                    {stat.trend}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main chart */}
          <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-100 shadow-sm flex flex-col">
            <h3 className="text-lg font-semibold text-gray-800 mb-6">Activity Overview</h3>
            <div className="flex-1 flex items-end justify-between gap-2 h-64 mt-4 pb-2 border-b border-gray-100 relative">
              {chartData.map((data, i) => (
                <div key={i} className="w-full flex flex-col justify-end items-center group cursor-pointer h-full relative">
                  <div 
                    className="w-4/5 bg-olive-500/80 hover:bg-olive-600 rounded-t-md transition-all duration-300 relative z-10" 
                    style={{ height: `${data.value}%` }}
                  >
                     {/* Tooltip on hover */}
                     <div className="opacity-0 group-hover:opacity-100 absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs py-1 px-2 rounded pointer-events-none transition-opacity whitespace-nowrap z-20">
                        {data.value} Units
                     </div>
                  </div>
                  <span className="text-xs text-gray-500 mt-3 absolute -bottom-7">{data.label}</span>
                </div>
              ))}
              
              {/* Background grid lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none z-0">
                <div className="border-t border-gray-100 w-full h-0"></div>
                <div className="border-t border-gray-100 w-full h-0"></div>
                <div className="border-t border-gray-100 w-full h-0"></div>
                <div className="border-t border-gray-100 w-full h-0"></div>
                <div className="border-t border-gray-100 w-full h-0"></div>
              </div>
            </div>
            <div className="h-6"></div> {/* Spacer for x-axis labels */}
          </div>

          {/* Data list / Recent activity */}
          <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm overflow-hidden flex flex-col">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-gray-800">Recent Updates</h3>
                <button className="text-olive-600 text-sm font-medium hover:underline">View All</button>
             </div>
             
             <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
               {tableData.slice(0, 5).map((row, i) => (
                 <div key={i} className="flex gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
                   <div className="w-10 h-10 bg-olive-50 rounded-full flex items-center justify-center text-olive-600 flex-shrink-0">
                      <i className={`bx ${i % 2 === 0 ? 'bx-file' : (i % 3 === 0 ? 'bx-check-circle' : 'bx-refresh')} text-lg`}></i>
                   </div>
                   <div className="flex-1 py-1 overflow-hidden">
                     <div className="font-medium text-gray-900 truncate">{row[0]}</div>
                     <div className="text-sm text-gray-500 truncate">{row[1]}</div>
                   </div>
                   <div className="text-xs font-medium text-gray-400 pt-2 whitespace-nowrap">
                     {i === 0 ? 'Just now' : `${i * 2 + 1}h ago`}
                   </div>
                 </div>
               ))}
             </div>
          </div>
        </div>

        {/* Detailed Data Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
             <h3 className="text-lg font-semibold text-gray-800">Detailed Records</h3>
             <div className="relative">
               <i className="bx bx-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
               <input type="text" placeholder="Search records..." className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-olive-500 focus:ring-1 focus:ring-olive-500 w-64" />
             </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50">
                  {tableHeaders.map((header, i) => (
                    <th key={i} className="py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tableData.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50/50 transition-colors">
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className="py-4 px-6 text-sm text-gray-700 whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500 bg-gray-50/30">
            <span>Showing 1 to {tableData.length} of {tableData.length + 12} entries</span>
            <div className="flex gap-2">
              <button className="px-3 py-1 border border-gray-200 rounded hover:bg-white disabled:opacity-50" disabled>Prev</button>
              <button className="px-3 py-1 bg-olive-600 text-white rounded hover:bg-olive-700">1</button>
              <button className="px-3 py-1 border border-gray-200 rounded hover:bg-white">2</button>
              <button className="px-3 py-1 border border-gray-200 rounded hover:bg-white">3</button>
              <button className="px-3 py-1 border border-gray-200 rounded hover:bg-white">Next</button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
