import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Eye, Edit, Trash2, Users, FileText, TrendingUp, DollarSign } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    sent: 0,
    approved: 0,
    rejected: 0,
    totalValue: 0,
  });

  useEffect(() => {
    fetchQuotations();
  }, []);

  const fetchQuotations = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/quotations`);
      setQuotations(response.data);
      calculateStats(response.data);
    } catch (error) {
      toast.error("Teklifler yüklenirken hata oluştu");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    const stats = {
      total: data.length,
      draft: data.filter((q) => q.status === "Draft").length,
      sent: data.filter((q) => q.status === "Sent").length,
      approved: data.filter((q) => q.status === "Approved").length,
      rejected: data.filter((q) => q.status === "Rejected").length,
      totalValue: data.reduce((sum, q) => sum + (q.total || 0), 0),
    };
    setStats(stats);
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`${API}/quotations/${selectedQuotation.id}`);
      toast.success("Teklif başarıyla silindi");
      fetchQuotations();
      setDeleteDialogOpen(false);
    } catch (error) {
      toast.error("Teklif silinirken hata oluştu");
      console.error(error);
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      Draft: "secondary",
      Sent: "default",
      Approved: "success",
      Rejected: "destructive",
    };
    const labels = {
      Draft: "Taslak",
      Sent: "Gönderildi",
      Approved: "Onaylandı",
      Rejected: "Reddedildi",
    };
    return (
      <Badge variant={variants[status]} className={`status-${status.toLowerCase()}`}>
        {labels[status]}
      </Badge>
    );
  };

  const filteredQuotations = quotations.filter(
    (q) =>
      q.quotation_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50" data-testid="dashboard-page">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-slate-800" style={{ fontFamily: 'Space Grotesk' }}>
                Teklif Yönetimi
              </h1>
              <p className="text-slate-600 mt-1">Satış tekliflerinizi yönetin</p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => navigate("/customers")}
                data-testid="customers-button"
              >
                <Users className="w-4 h-4 mr-2" />
                Müşteriler
              </Button>
              <Button
                onClick={() => navigate("/quotations/new")}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                data-testid="create-quotation-button"
              >
                <Plus className="w-4 h-4 mr-2" />
                Yeni Teklif
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="glass card-hover border-0" data-testid="total-quotations-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Toplam Teklif</CardTitle>
              <FileText className="w-4 h-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-800">{stats.total}</div>
              <p className="text-xs text-slate-500 mt-1">Tüm teklifler</p>
            </CardContent>
          </Card>

          <Card className="glass card-hover border-0">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Onaylanan</CardTitle>
              <TrendingUp className="w-4 h-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{stats.approved}</div>
              <p className="text-xs text-slate-500 mt-1">Başarılı teklifler</p>
            </CardContent>
          </Card>

          <Card className="glass card-hover border-0">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Gönderildi</CardTitle>
              <FileText className="w-4 h-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{stats.sent}</div>
              <p className="text-xs text-slate-500 mt-1">Bekleyen teklifler</p>
            </CardContent>
          </Card>

          <Card className="glass card-hover border-0" data-testid="total-value-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Toplam Değer</CardTitle>
              <DollarSign className="w-4 h-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">
                {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(stats.totalValue)}
              </div>
              <p className="text-xs text-slate-500 mt-1">Tüm teklifler</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <Card className="glass border-0 mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <Input
                placeholder="Teklif numarası veya müşteri adı ile ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white border-slate-200"
                data-testid="search-input"
              />
            </div>
          </CardContent>
        </Card>

        {/* Quotations List */}
        <Card className="glass border-0">
          <CardHeader>
            <CardTitle className="text-xl">Teklifler</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <p className="mt-4 text-slate-600">Yükleniyor...</p>
              </div>
            ) : filteredQuotations.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Henüz teklif bulunmuyor</p>
                <Button
                  onClick={() => navigate("/quotations/new")}
                  className="mt-4"
                  data-testid="empty-state-create-button"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  İlk Teklifi Oluştur
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Teklif No</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Müşteri</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Durum</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Toplam</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">Kar</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Tarih</th>
                      <th className="text-right py-3 px-4 text-sm font-semibold text-slate-700">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredQuotations.map((quotation) => (
                      <tr
                        key={quotation.id}
                        className="border-b border-slate-100 hover:bg-slate-50"
                        data-testid={`quotation-row-${quotation.id}`}
                      >
                        <td className="py-4 px-4 font-medium text-slate-800">{quotation.quotation_number}</td>
                        <td className="py-4 px-4 text-slate-700">{quotation.customer_name}</td>
                        <td className="py-4 px-4">{getStatusBadge(quotation.status)}</td>
                        <td className="py-4 px-4 text-right font-semibold text-slate-800">
                          {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(quotation.total)}
                        </td>
                        <td className="py-4 px-4 text-right font-semibold text-green-600">
                          {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(quotation.total_profit)}
                        </td>
                        <td className="py-4 px-4 text-slate-600">
                          {new Date(quotation.created_at).toLocaleDateString('tr-TR')}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/quotations/${quotation.id}`)}
                              data-testid={`view-button-${quotation.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => navigate(`/quotations/${quotation.id}/edit`)}
                              data-testid={`edit-button-${quotation.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedQuotation(quotation);
                                setDeleteDialogOpen(true);
                              }}
                              data-testid={`delete-button-${quotation.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Teklifi Sil</AlertDialogTitle>
            <AlertDialogDescription>
              {selectedQuotation?.quotation_number} numaralı teklifi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>İptal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Sil
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Dashboard;