import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Edit, FileText } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const QuotationDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [quotation, setQuotation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuotation();
  }, [id]);

  const fetchQuotation = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/quotations/${id}`);
      setQuotation(response.data);
    } catch (error) {
      toast.error("Teklif yüklenirken hata oluştu");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await axios.put(`${API}/quotations/${id}`, { status: newStatus });
      toast.success("Durum başarıyla güncellendi");
      fetchQuotation();
    } catch (error) {
      toast.error("Durum güncellenirken hata oluştu");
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-slate-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center">
        <div className="text-center">
          <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">Teklif bulunamadı</p>
          <Button onClick={() => navigate("/")} className="mt-4">
            Ana Sayfaya Dön
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50" data-testid="quotation-detail-page">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate("/")} data-testid="back-button">
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-slate-800" style={{ fontFamily: 'Space Grotesk' }}>
                  {quotation.quotation_number}
                </h1>
                <p className="text-slate-600 mt-1">{quotation.customer_name}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => navigate(`/quotations/${id}/edit`)}
                data-testid="edit-button"
              >
                <Edit className="w-4 h-4 mr-2" />
                Düzenle
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Info Card */}
        <Card className="glass border-0 mb-6">
          <CardHeader>
            <CardTitle>Teklif Bilgileri</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-slate-600 mb-1">Teklif Numarası</p>
                <p className="font-semibold text-slate-800">{quotation.quotation_number}</p>
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Müşteri</p>
                <p className="font-semibold text-slate-800">{quotation.customer_name}</p>
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Tarih</p>
                <p className="font-semibold text-slate-800">
                  {new Date(quotation.created_at).toLocaleDateString('tr-TR')}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-1">Durum</p>
                <Select value={quotation.status} onValueChange={handleStatusChange}>
                  <SelectTrigger className="w-40" data-testid="status-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Draft">Taslak</SelectItem>
                    <SelectItem value="Sent">Gönderildi</SelectItem>
                    <SelectItem value="Approved">Onaylandı</SelectItem>
                    <SelectItem value="Rejected">Reddedildi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {quotation.notes && (
                <div className="md:col-span-2">
                  <p className="text-sm text-slate-600 mb-1">Notlar</p>
                  <p className="text-slate-700">{quotation.notes}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Items Table */}
        <Card className="glass border-0 mb-6">
          <CardHeader>
            <CardTitle>Ürünler</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-2 text-sm font-semibold text-slate-700">No</th>
                    <th className="text-left py-3 px-2 text-sm font-semibold text-slate-700">Ürün Kodu</th>
                    <th className="text-left py-3 px-2 text-sm font-semibold text-slate-700">Açıklama</th>
                    <th className="text-right py-3 px-2 text-sm font-semibold text-slate-700">Miktar</th>
                    <th className="text-left py-3 px-2 text-sm font-semibold text-slate-700">Birim</th>
                    <th className="text-right py-3 px-2 text-sm font-semibold text-slate-700">Birim Fiyat</th>
                    <th className="text-right py-3 px-2 text-sm font-semibold text-slate-700">Toplam</th>
                    <th className="text-right py-3 px-2 text-sm font-semibold text-slate-700">Kar %</th>
                  </tr>
                </thead>
                <tbody>
                  {quotation.items.map((item) => (
                    <tr key={item.no} className="border-b border-slate-100" data-testid={`item-row-${item.no}`}>
                      <td className="py-3 px-2 text-slate-700">{item.no}</td>
                      <td className="py-3 px-2 text-slate-700">{item.product_code}</td>
                      <td className="py-3 px-2 text-slate-700">{item.product_description}</td>
                      <td className="py-3 px-2 text-right text-slate-700">{item.quantity}</td>
                      <td className="py-3 px-2 text-slate-700">{item.unit}</td>
                      <td className="py-3 px-2 text-right text-slate-700">
                        {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(item.unit_price)}
                      </td>
                      <td className="py-3 px-2 text-right font-semibold text-slate-800">
                        {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(item.total_price)}
                      </td>
                      <td className="py-3 px-2 text-right text-green-600 font-semibold">
                        {item.profit_margin.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Summary */}
        <Card className="glass border-0">
          <CardHeader>
            <CardTitle>Özet</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between py-2">
                <span className="text-slate-600">Ara Toplam:</span>
                <span className="font-semibold text-slate-800">
                  {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(quotation.subtotal)}
                </span>
              </div>
              {quotation.discount_percentage > 0 && (
                <div className="flex justify-between py-2">
                  <span className="text-slate-600">İndirim ({quotation.discount_percentage}%):</span>
                  <span className="font-semibold text-red-600">
                    -{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(quotation.discount_amount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-3 border-t-2 border-slate-300">
                <span className="text-lg font-semibold text-slate-700">Toplam:</span>
                <span className="text-2xl font-bold text-blue-600" data-testid="total-amount">
                  {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(quotation.total)}
                </span>
              </div>
              <div className="flex justify-between py-2 bg-slate-50 px-4 rounded-lg">
                <span className="text-slate-600">Toplam Maliyet:</span>
                <span className="font-semibold text-slate-800">
                  {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(quotation.total_cost)}
                </span>
              </div>
              <div className="flex justify-between py-2 bg-green-50 px-4 rounded-lg">
                <span className="text-green-700 font-semibold">Toplam Kar:</span>
                <span className="font-bold text-green-600" data-testid="total-profit">
                  {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(quotation.total_profit)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default QuotationDetail;