import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Cloud,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {
  CookSopStep,
  InventoryCategory,
  InventoryItem,
  IssueSeverity,
  IssueStatus,
  KitchenIssue,
  KitchenStation,
} from '../../types/schema';

interface CooksWorkspaceProps {
  inventory: InventoryItem[];
  sops: CookSopStep[];
  issues: KitchenIssue[];
  onUpdateInventoryQty: (id: string, delta: number) => void;
  onAddInventoryItem: (item: InventoryItem) => void;
  onToggleSop: (id: string) => void;
  onResetSops: () => void;
  onAddIssue: (issue: KitchenIssue) => void;
  onCycleIssueStatus: (id: string) => void;
  onDeleteIssue: (id: string) => void;
  cloudSynced?: boolean;
}

type CooksTab = 'sops' | 'inventory' | 'issues';

export const CooksWorkspace: React.FC<CooksWorkspaceProps> = ({
  inventory,
  sops,
  issues,
  onUpdateInventoryQty,
  onAddInventoryItem,
  onToggleSop,
  onResetSops,
  onAddIssue,
  onCycleIssueStatus,
  onDeleteIssue,
  cloudSynced = false,
}) => {
  const [tab, setTab] = useState<CooksTab>('sops');
  const [catFilter, setCatFilter] = useState<'ALL' | InventoryCategory>('ALL');

  // New issue form
  const [issueTitle, setIssueTitle] = useState('');
  const [issueStation, setIssueStation] = useState<KitchenStation>('Tadka & Curry');
  const [issueSeverity, setIssueSeverity] = useState<IssueSeverity>('Medium');
  const [issueNotes, setIssueNotes] = useState('');

  // New inventory item form
  const [showAddItem, setShowAddItem] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<InventoryCategory>('Protein');
  const [newQty, setNewQty] = useState(5);
  const [newUnit, setNewUnit] = useState('kg');
  const [newMin, setNewMin] = useState(3);
  const [newSupplier, setNewSupplier] = useState('');

  const lowStockItems = useMemo(
    () => inventory.filter((item) => item.quantity <= item.minThreshold),
    [inventory]
  );

  const openIssuesCount = issues.filter((i) => i.status !== 'Resolved').length;
  const completedSops = sops.filter((s) => s.completed).length;
  const sopPercent = sops.length > 0 ? Math.round((completedSops / sops.length) * 100) : 0;

  const groupedSops = useMemo(() => {
    const map = new Map<string, CookSopStep[]>();
    for (const s of sops) {
      const existing = map.get(s.station) || [];
      existing.push(s);
      map.set(s.station, existing);
    }
    return Array.from(map.entries());
  }, [sops]);

  const filteredInventory =
    catFilter === 'ALL' ? inventory : inventory.filter((i) => i.category === catFilter);

  const handleSubmitIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim()) return;
    onAddIssue({
      id: `iss_${Date.now()}`,
      title: issueTitle.trim(),
      station: issueStation,
      severity: issueSeverity,
      status: 'Open',
      reportedBy: 'Cook on Shift',
      notes: issueNotes.trim(),
      createdAtLabel: 'Just now',
    });
    setIssueTitle('');
    setIssueNotes('');
  };

  const handleSubmitItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddInventoryItem({
      id: `inv_${Date.now()}`,
      name: newName.trim(),
      category: newCat,
      quantity: Math.max(0, Number(newQty) || 0),
      unit: newUnit.trim() || 'pcs',
      minThreshold: Math.max(0, Number(newMin) || 0),
      supplier: newSupplier.trim() || 'Local Tricity Vendor',
      lastRestocked: 'Today',
    });
    setNewName('');
    setNewSupplier('');
    setShowAddItem(false);
  };

  const statusColor = (status: IssueStatus) => {
    if (status === 'Resolved') return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (status === 'In Progress') return 'text-amber-800 bg-amber-50 border-amber-200';
    return 'text-red-700 bg-red-50 border-red-200';
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-amber-700 flex items-center gap-2">
            <span>Cooks &amp; Prep Station</span>
            {cloudSynced && (
              <span className="inline-flex items-center gap-1 font-normal text-emerald-700">
                <Cloud className="h-3 w-3" /> Cloud Synced
              </span>
            )}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            SOPs, Shift Issues &amp; Inventory
          </h1>
        </div>
        <div className="inline-flex rounded-xl bg-slate-200/80 p-1 w-full sm:w-auto">
          {([
            { id: 'sops', label: `SOPs (${completedSops}/${sops.length})`, icon: ClipboardCheck },
            { id: 'inventory', label: `Inventory (${lowStockItems.length} low)`, icon: Package },
            { id: 'issues', label: `Issues (${openIssuesCount})`, icon: Wrench },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer min-h-[38px] ${
                tab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick KPI Strip */}
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-slate-200 border border-slate-200 font-mono-tabular">
        <div className="bg-white p-4">
          <p className="font-sans text-[11px] text-slate-500">SOP completion</p>
          <p className="text-2xl font-bold text-emerald-700 mt-0.5">{sopPercent}%</p>
        </div>
        <div className="bg-white p-4">
          <p className="font-sans text-[11px] text-slate-500">Low stock items</p>
          <p className={`text-2xl font-bold mt-0.5 ${lowStockItems.length > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
            {lowStockItems.length}
          </p>
        </div>
        <div className="bg-white p-4">
          <p className="font-sans text-[11px] text-slate-500">Open issues</p>
          <p className={`text-2xl font-bold mt-0.5 ${openIssuesCount > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
            {openIssuesCount}
          </p>
        </div>
      </div>

      {/* TAB 1: SOP Checklists */}
      {tab === 'sops' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-200"
                style={{ width: `${sopPercent}%` }}
              />
            </div>
            <button
              type="button"
              onClick={onResetSops}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Shift
            </button>
          </div>

          <div className="space-y-5">
            {groupedSops.map(([station, steps]) => (
              <section key={station} className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">{station}</h2>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    {steps.filter((s) => s.completed).length}/{steps.length} done
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {steps.map((step) => (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => onToggleSop(step.id)}
                      className="w-full text-left px-5 py-4 flex items-start gap-3.5 hover:bg-slate-50/70 transition cursor-pointer"
                    >
                      {step.completed ? (
                        <CheckSquare className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className={`text-sm font-bold ${step.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                            {step.title}
                          </p>
                          <span className="font-mono-tabular text-[11px] font-semibold text-amber-700 shrink-0">
                            {step.targetSpec} · {step.timeWindow}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{step.detail}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Inventory Management */}
      {tab === 'inventory' && (
        <div className="space-y-5">
          {lowStockItems.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-300 px-5 py-4 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Restock alert ({lowStockItems.length} items at or below par):</p>
                <p className="mt-0.5">
                  {lowStockItems.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(' · ')}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['ALL', 'Protein', 'Grains & Dal', 'Oils & Spices', 'Packaging'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    catFilter === cat ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {cat === 'ALL' ? 'All Items' : cat}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAddItem((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-400" />
              Add Stock Item
            </button>
          </div>

          {showAddItem && (
            <form onSubmit={handleSubmitItem} className="rounded-2xl bg-white border border-slate-200 p-5 grid grid-cols-2 sm:grid-cols-6 gap-3">
              <input
                type="text"
                required
                placeholder="Item name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
              />
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as InventoryCategory)}
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="Protein">Protein</option>
                <option value="Grains & Dal">Grains &amp; Dal</option>
                <option value="Oils & Spices">Oils &amp; Spices</option>
                <option value="Packaging">Packaging</option>
              </select>
              <input
                type="number"
                step="0.1"
                placeholder="Qty"
                value={newQty}
                onChange={(e) => setNewQty(Number(e.target.value))}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono-tabular"
              />
              <input
                type="text"
                placeholder="Unit (kg/pcs)"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="0.1"
                placeholder="Min par"
                value={newMin}
                onChange={(e) => setNewMin(Number(e.target.value))}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono-tabular"
              />
              <input
                type="text"
                placeholder="Supplier"
                value={newSupplier}
                onChange={(e) => setNewSupplier(e.target.value)}
                className="col-span-2 sm:col-span-4 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="col-span-2 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Save Item
              </button>
            </form>
          )}

          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Item &amp; Supplier</th>
                    <th className="px-3 py-3 font-semibold">Category</th>
                    <th className="px-3 py-3 font-semibold text-right">Stock</th>
                    <th className="px-3 py-3 font-semibold text-right">Par Min</th>
                    <th className="px-5 py-3 font-semibold text-right">Quick Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInventory.map((item) => {
                    const isLow = item.quantity <= item.minThreshold;
                    const step = item.unit === 'pcs' ? 20 : item.unit === 'kg' || item.unit === 'L' ? 0.5 : 1;
                    return (
                      <tr key={item.id} className={isLow ? 'bg-amber-50/40' : ''}>
                        <td className="px-5 py-3">
                          <p className="font-bold text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-500">{item.supplier} · Restocked {item.lastRestocked}</p>
                        </td>
                        <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{item.category}</td>
                        <td className={`px-3 py-3 text-right font-mono-tabular font-bold whitespace-nowrap ${isLow ? 'text-amber-700' : 'text-slate-900'}`}>
                          {item.quantity} {item.unit}
                          {isLow && <span className="block text-[10px] font-sans text-amber-700">Low stock</span>}
                        </td>
                        <td className="px-3 py-3 text-right font-mono-tabular text-slate-500 whitespace-nowrap">
                          {item.minThreshold} {item.unit}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateInventoryQty(item.id, -step)}
                              aria-label={`Use ${item.name}`}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white h-8 w-8 text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateInventoryQty(item.id, step)}
                              aria-label={`Restock ${item.name}`}
                              className="inline-flex items-center justify-center rounded-lg bg-slate-900 h-8 w-8 text-white hover:bg-slate-800 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Shift Cooking Issues Tracker */}
      {tab === 'issues' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSubmitIssue} className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-slate-900">Report Cooking / Prep Issue</h2>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Issue Summary</span>
              <input
                type="text"
                required
                value={issueTitle}
                onChange={(e) => setIssueTitle(e.target.value)}
                placeholder="e.g. Egg delivery delayed 20 min"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Station</span>
                <select
                  value={issueStation}
                  onChange={(e) => setIssueStation(e.target.value as KitchenStation)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs"
                >
                  <option value="Boil & Grill">Boil &amp; Grill</option>
                  <option value="Tadka & Curry">Tadka &amp; Curry</option>
                  <option value="Salad & Packing">Salad &amp; Packing</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Supply">Supply</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Severity</span>
                <select
                  value={issueSeverity}
                  onChange={(e) => setIssueSeverity(e.target.value as IssueSeverity)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Action Notes</span>
              <textarea
                rows={3}
                value={issueNotes}
                onChange={(e) => setIssueNotes(e.target.value)}
                placeholder="Steps taken or needed from owner..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              Log Kitchen Issue
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {issues.map((issue) => (
              <div key={issue.id} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {issue.station} · {issue.severity} Priority · {issue.reportedBy} · {issue.createdAtLabel}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">{issue.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCycleIssueStatus(issue.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${statusColor(issue.status)}`}
                    >
                      {issue.status === 'Resolved' && <CheckCircle2 className="h-3 w-3" />}
                      {issue.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteIssue(issue.id)}
                      aria-label="Delete issue"
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {issue.notes && <p className="text-xs text-slate-600">{issue.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
