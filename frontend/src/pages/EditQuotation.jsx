import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const EditQuotation = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(null);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [quotationRes, customersRes] = await Promise.all([
        axios.get(`${API}/quotations/${id}`),
        axios.get(`${API}/customers`),
      ]);
      
      setCustomers(customersRes.data);
      
      // Transform quotation data for form
      const quotation = quotationRes.data;
      setFormData({
        customer_id: quotation.customer_id,
        discount_percentage: quotation.discount_percentage,
        notes: quotation.notes || "",
        items: quotation.items.map(item => ({
          product_code: item.product_code,
          product_description: item.product_description,
          quantity: item.quantity,
          unit: item.unit,
          unit_price: item.unit_price,
          delivery_time: item.delivery_time || "",
          notes: item.notes || "",
          purchase_unit_price: item.purchase_unit_price || 0,
          supplier: item.supplier || "",
          customer_product_code: item.customer_product_code || "",
          purchase_note: item.purchase_note || "",
          production_date: item.production_date || "",
          packaging_type: item.packaging_type || "",
          manufacturer_brand: item.manufacturer_brand || "",
        })),
      });
    } catch (error) {
      toast.error("Teklif yüklenirken hata oluştu");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        {
          product_code: "",
          product_description: "",
          quantity: 1,
          unit: "Adet",
          unit_price: 0,
          delivery_time: "",
          notes: "",
          purchase_unit_price: 0,
          supplier: "",
          customer_product_code: "",
          purchase_note: "",
          production_date: "",
          packaging_type: "",
          manufacturer_brand: "",
        },
      ],
    });
  };

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.customer_id) {
      toast.error("Lütfen bir müşteri seçin");
      return;
    }

    if (formData.items.length === 0) {
      toast.error("En az bir ürün eklemelisiniz");
      return;
    }

    setSaving(true);
    try {
      await axios.put(`${API}/quotations/${id}`, formData);
      toast.success("Teklif başarıyla güncellendi");
      navigate(`/quotations/${id}`);
    } catch (error) {
      toast.error("Teklif güncellenirken hata oluştu");
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const calculateItemTotal = (item) => {
    return item.quantity * item.unit_price;
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discount = subtotal * (formData.discount_percentage / 100);
    return subtotal - discount;
  };

  if (loading || !formData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-slate-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50" data-testid="edit-quotation-page">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate(`/quotations/${id}`)} data-testid="back-button">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-slate-800" style={{ fontFamily: 'Space Grotesk' }}>
                Teklif Düzenle
              </h1>
              <p className="text-slate-600 mt-1">Teklif bilgilerini güncelleyin</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit}>
          {/* Customer Selection */}
          <Card className="glass border-0 mb-6">
            <CardHeader>
              <CardTitle>Müşteri Bilgileri</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="customer">Müşteri Seç *</Label>
                  <Select
                    value={formData.customer_id}
                    onValueChange={(value) => setFormData({ ...formData, customer_id: value })}
                  >
                    <SelectTrigger data-testid="customer-select">
                      <SelectValue placeholder="Müşteri seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.company_name} - {customer.contact_person}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Items - Same as CreateQuotation */}
          <Card className="glass border-0 mb-6">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Ürünler</CardTitle>
                <Button type="button" onClick={addItem} size="sm" data-testid="add-item-button">
                  <Plus className="w-4 h-4 mr-2" />
                  Ürün Ekle
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {formData.items.map((item, index) => (
                  <Card key={index} className="border border-slate-200">
                    <CardContent className="pt-6">
                      <div className="flex justify-between items-start mb-4">
                        <h3 className="font-semibold text-slate-700">Ürün #{index + 1}</h3>
                        {formData.items.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(index)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <Label>Ürün Kodu *</Label>
                          <Input
                            value={item.product_code}
                            onChange={(e) => updateItem(index, "product_code", e.target.value)}
                            placeholder="ÜRN-001"
                            required
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Label>Ürün Açıklaması *</Label>
                          <Input
                            value={item.product_description}
                            onChange={(e) => updateItem(index, "product_description", e.target.value)}
                            placeholder="Ürün açıklaması"
                            required
                          />
                        </div>
                        <div>
                          <Label>Miktar *</Label>
                          <Input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateItem(index, "quantity", parseFloat(e.target.value) || 0)}
                            min="0"
                            step="0.01"
                            required
                          />
                        </div>
                        <div>
                          <Label>Birim *</Label>
                          <Input
                            value={item.unit}
                            onChange={(e) => updateItem(index, "unit", e.target.value)}
                            placeholder="Adet, Kg, Lt"
                            required
                          />
                        </div>
                        <div>
                          <Label>Birim Fiyatı (₺) *</Label>
                          <Input
                            type="number"
                            value={item.unit_price}
                            onChange={(e) => updateItem(index, "unit_price", parseFloat(e.target.value) || 0)}
                            min="0"
                            step="0.01"
                            required
                          />
                        </div>
                        <div>
                          <Label>Alış Birim Fiyatı (₺)</Label>
                          <Input
                            type="number"
                            value={item.purchase_unit_price}
                            onChange={(e) => updateItem(index, "purchase_unit_price", parseFloat(e.target.value) || 0)}
                            min="0"
                            step="0.01"
                          />
                        </div>
                        <div>
                          <Label>Müşteri Ürün Kodu</Label>
                          <Input
                            value={item.customer_product_code}
                            onChange={(e) => updateItem(index, "customer_product_code", e.target.value)}
                            placeholder="MÜŞ-001"
                          />
                        </div>
                        <div>
                          <Label>Teslim Süresi</Label>
                          <Input
                            value={item.delivery_time}
                            onChange={(e) => updateItem(index, "delivery_time", e.target.value)}
                            placeholder="5 iş günü"
                          />
                        </div>
                        <div>
                          <Label>Tedarikçi</Label>
                          <Input
                            value={item.supplier}
                            onChange={(e) => updateItem(index, "supplier", e.target.value)}
                            placeholder="Tedarikçi adı"
                          />
                        </div>
                        <div>
                          <Label>Üretim Tarihi</Label>
                          <Input
                            type="date"
                            value={item.production_date}
                            onChange={(e) => updateItem(index, "production_date", e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Paketleme Tipi</Label>
                          <Input
                            value={item.packaging_type}
                            onChange={(e) => updateItem(index, "packaging_type", e.target.value)}
                            placeholder="Karton kutu"
                          />
                        </div>
                        <div>
                          <Label>Üretici / Marka</Label>
                          <Input
                            value={item.manufacturer_brand}
                            onChange={(e) => updateItem(index, "manufacturer_brand", e.target.value)}
                            placeholder="Marka adı"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Label>Notlar</Label>
                          <Input
                            value={item.notes}
                            onChange={(e) => updateItem(index, "notes", e.target.value)}
                            placeholder="Ürün ile ilgili notlar"
                          />
                        </div>
                        <div>
                          <Label>Satınalmaya Not</Label>
                          <Input
                            value={item.purchase_note}
                            onChange={(e) => updateItem(index, "purchase_note", e.target.value)}
                            placeholder="Satınalma notu"
                          />
                        </div>
                      </div>
                      
                      <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                        <p className="text-sm text-slate-600">
                          Toplam Fiyat: <span className="font-semibold text-slate-800">
                            {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(calculateItemTotal(item))}
                          </span>
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Summary & Notes */}
          <Card className="glass border-0 mb-6">
            <CardHeader>
              <CardTitle>Özet ve Notlar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="discount">İndirim Oranı (%)</Label>
                  <Input
                    id="discount"
                    type="number"
                    value={formData.discount_percentage}
                    onChange={(e) => setFormData({ ...formData, discount_percentage: parseFloat(e.target.value) || 0 })}
                    min="0"
                    max="100"
                    step="0.01"
                  />
                </div>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Ara Toplam:</span>
                      <span className="font-semibold">
                        {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(calculateSubtotal())}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">İndirim:</span>
                      <span className="font-semibold text-red-600">
                        -{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(calculateSubtotal() * (formData.discount_percentage / 100))}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-300">
                      <span className="font-semibold text-slate-700">Toplam:</span>
                      <span className="font-bold text-lg text-blue-600">
                        {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(calculateTotal())}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="notes">Genel Notlar</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Teklif ile ilgili genel notlar"
                    rows={4}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => navigate(`/quotations/${id}`)} data-testid="cancel-button">
              İptal
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
              data-testid="save-button"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Kaydediliyor...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Değişiklikleri Kaydet
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditQuotation;