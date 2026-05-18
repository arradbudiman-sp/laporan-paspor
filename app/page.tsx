"use client";

import { useEffect, useMemo, useState } from "react";
import {
  collection,
  addDoc,
  onSnapshot,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileText, Trash2, Eye, X, LayoutDashboard, History } from "lucide-react";

interface Penerbitan {
  elektronik10L: string;
  elektronik10P: string;
  elektronik5L: string;
  elektronik5P: string;
  nonelektronik10L: string;
  nonelektronik10P: string;
  nonelektronik5L: string;
  nonelektronik5P: string;
}

interface Rusak {
  cacatProduksiL: string;
  cacatProduksiP: string;
  gagalCetakL: string;
  gagalCetakP: string;
  gagalUjiL: string;
  gagalUjiP: string;
  pembacaanChipL: string;
  pembacaanChipP: string;
}

interface Laporan {
  id: string;
  createdAt: number;
  tanggal: string;
  detailPenerbitan: Penerbitan;
  detailRusak: Rusak;
  penerbitan: number;
  rusak: number;
  total: number;
  catatan: string;
}

const initialPenerbitan: Penerbitan = {
  elektronik10L: "",
  elektronik10P: "",
  elektronik5L: "",
  elektronik5P: "",
  nonelektronik10L: "",
  nonelektronik10P: "",
  nonelektronik5L: "",
  nonelektronik5P: "",
};

const initialRusak: Rusak = {
  cacatProduksiL: "",
  cacatProduksiP: "",
  gagalCetakL: "",
  gagalCetakP: "",
  gagalUjiL: "",
  gagalUjiP: "",
  pembacaanChipL: "",
  pembacaanChipP: "",
};

const getToday = () => new Date().toISOString().split("T")[0];
const toNumber = (value: string | number | undefined) => Number(value) || 0;

export default function Dashboard() {
  const [tanggal, setTanggal] = useState(getToday());
  const [penerbitan, setPenerbitan] = useState<Penerbitan>(initialPenerbitan);
  const [rusak, setRusak] = useState<Rusak>(initialRusak);
  const [catatan, setCatatan] = useState("");
  const [laporan, setLaporan] = useState<Laporan[]>([]);
  const [selectedLaporan, setSelectedLaporan] = useState<Laporan | null>(null);
  const [filterBulan, setFilterBulan] = useState("");
  const [filterTahun, setFilterTahun] = useState("");
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, "laporan_paspor"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const result = snapshot.docs.map((docItem) => ({
        id: docItem.id,
        ...docItem.data(),
      })) as Laporan[];

      setLaporan(result);
    });

    return () => unsubscribe();
  }, []);

  const totalPenerbitan = useMemo(() => {
    return Object.values(penerbitan).reduce(
      (sum, item) => sum + toNumber(item),
      0
    );
  }, [penerbitan]);

  const totalRusak = useMemo(() => {
    return Object.values(rusak).reduce((sum, item) => sum + toNumber(item), 0);
  }, [rusak]);

  const grandTotal = totalPenerbitan + totalRusak;

  const laporanFilter = useMemo(() => {
    return laporan.filter((item) => {
      const currentDate = new Date(item.tanggal);

      const bulan = String(currentDate.getMonth() + 1).padStart(2, "0");
      const tahun = String(currentDate.getFullYear());

      const validBulan = filterBulan ? bulan === filterBulan : true;
      const validTahun = filterTahun ? tahun === filterTahun : true;

      return validBulan && validTahun;
    });
  }, [laporan, filterBulan, filterTahun]);

  const totalBulananPenerbitan = laporanFilter.reduce(
    (sum, item) => sum + toNumber(item.penerbitan),
    0
  );

  const totalBulananRusak = laporanFilter.reduce(
    (sum, item) => sum + toNumber(item.rusak),
    0
  );

  const totalBulananKeseluruhan = laporanFilter.reduce(
    (sum, item) => sum + toNumber(item.total),
    0
  );

  const handleInput = <T extends Penerbitan | Rusak>(
    setter: React.Dispatch<React.SetStateAction<T>>,
    field: keyof T,
    value: string
  ) => {
    setter((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setTanggal(getToday());
    setPenerbitan(initialPenerbitan);
    setRusak(initialRusak);
    setCatatan("");
  };

  const simpanLaporan = async () => {
    const newData = {
      createdAt: Date.now(),
      tanggal,
      detailPenerbitan: { ...penerbitan },
      detailRusak: { ...rusak },
      penerbitan: totalPenerbitan,
      rusak: totalRusak,
      total: grandTotal,
      catatan,
    };

    try {
      await addDoc(collection(db, "laporan_paspor"), newData);
      resetForm();
    } catch (error) {
      console.error(error);
      alert("Gagal menyimpan laporan");
    }
  };

  const hapusLaporan = async (id: string) => {
    try {
      await deleteDoc(doc(db, "laporan_paspor", id));

      if (selectedLaporan?.id === id) {
        setSelectedLaporan(null);
      }
    } catch (error) {
      console.error(error);
      alert("Gagal menghapus laporan");
    }
  };

  const renderTotal = (left: string | number | undefined, right: string | number | undefined) => {
    return toNumber(left) + toNumber(right);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-72 bg-blue-950 text-white p-6 transform transition-transform duration-300 ease-in-out ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <FileText className="h-8 w-8 text-blue-400" />
            <h1 className="text-xl font-bold leading-tight">
              SILAPASI
              <span className="block text-xs font-normal text-blue-300">
                Imigrasi Bekasi
              </span>
            </h1>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="md:hidden text-white hover:text-blue-300"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <nav className="space-y-2">
          <button
            onClick={() => {
              setActiveMenu("dashboard");
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 rounded-xl p-4 transition-colors ${
              activeMenu === "dashboard"
                ? "bg-blue-600 text-white"
                : "bg-blue-900/50 text-blue-200 hover:bg-blue-800"
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            Dashboard
          </button>

          <button
            onClick={() => {
              setActiveMenu("riwayat");
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 rounded-xl p-4 transition-colors ${
              activeMenu === "riwayat"
                ? "bg-blue-600 text-white"
                : "bg-blue-900/50 text-blue-200 hover:bg-blue-800"
            }`}
          >
            <History className="h-5 w-5" />
            Riwayat Laporan
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-auto">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center gap-4 mb-6">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 rounded-lg bg-blue-950 text-white"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          <h1 className="text-xl font-bold text-slate-800">SILAPASI</h1>
        </div>

        <div className="max-w-7xl mx-auto">
          {activeMenu === "dashboard" ? (
            <>
              {/* Header */}
              <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-slate-800">
                    Dashboard Laporan Paspor
                  </h1>
                  <p className="text-slate-500 mt-1">
                    Sistem Laporan Paspor Imigrasi Bekasi - Realtime
                  </p>
                </div>

                <Input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-auto bg-white"
                />
              </div>

              {/* Tables Grid */}
              <div className="grid xl:grid-cols-2 gap-6 mb-6">
                {/* Penerbitan Paspor */}
                <Card>
                  <CardHeader className="bg-blue-600 text-white rounded-t-xl">
                    <CardTitle className="text-xl">Penerbitan Paspor</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-blue-50">
                          <TableHead className="font-semibold">Jenis</TableHead>
                          <TableHead className="text-center font-semibold w-20">L</TableHead>
                          <TableHead className="text-center font-semibold w-20">P</TableHead>
                          <TableHead className="text-center font-semibold w-20">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell>Elektronik 10 Tahun</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={penerbitan.elektronik10L}
                              onChange={(e) =>
                                handleInput(setPenerbitan, "elektronik10L", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={penerbitan.elektronik10P}
                              onChange={(e) =>
                                handleInput(setPenerbitan, "elektronik10P", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold">
                            {renderTotal(penerbitan.elektronik10L, penerbitan.elektronik10P)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Elektronik 5 Tahun</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={penerbitan.elektronik5L}
                              onChange={(e) =>
                                handleInput(setPenerbitan, "elektronik5L", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={penerbitan.elektronik5P}
                              onChange={(e) =>
                                handleInput(setPenerbitan, "elektronik5P", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold">
                            {renderTotal(penerbitan.elektronik5L, penerbitan.elektronik5P)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Non Elektronik 10 Tahun</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={penerbitan.nonelektronik10L}
                              onChange={(e) =>
                                handleInput(setPenerbitan, "nonelektronik10L", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={penerbitan.nonelektronik10P}
                              onChange={(e) =>
                                handleInput(setPenerbitan, "nonelektronik10P", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold">
                            {renderTotal(penerbitan.nonelektronik10L, penerbitan.nonelektronik10P)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Non Elektronik 5 Tahun</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={penerbitan.nonelektronik5L}
                              onChange={(e) =>
                                handleInput(setPenerbitan, "nonelektronik5L", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={penerbitan.nonelektronik5P}
                              onChange={(e) =>
                                handleInput(setPenerbitan, "nonelektronik5P", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold">
                            {renderTotal(penerbitan.nonelektronik5L, penerbitan.nonelektronik5P)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                {/* Paspor Rusak */}
                <Card>
                  <CardHeader className="bg-red-600 text-white rounded-t-xl">
                    <CardTitle className="text-xl">Paspor Rusak</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-red-50">
                          <TableHead className="font-semibold">Kategori</TableHead>
                          <TableHead className="text-center font-semibold w-20">L</TableHead>
                          <TableHead className="text-center font-semibold w-20">P</TableHead>
                          <TableHead className="text-center font-semibold w-20">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell>Cacat Produksi</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={rusak.cacatProduksiL}
                              onChange={(e) =>
                                handleInput(setRusak, "cacatProduksiL", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={rusak.cacatProduksiP}
                              onChange={(e) =>
                                handleInput(setRusak, "cacatProduksiP", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold">
                            {renderTotal(rusak.cacatProduksiL, rusak.cacatProduksiP)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Gagal Cetak</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={rusak.gagalCetakL}
                              onChange={(e) =>
                                handleInput(setRusak, "gagalCetakL", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={rusak.gagalCetakP}
                              onChange={(e) =>
                                handleInput(setRusak, "gagalCetakP", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold">
                            {renderTotal(rusak.gagalCetakL, rusak.gagalCetakP)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Gagal Uji</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={rusak.gagalUjiL}
                              onChange={(e) =>
                                handleInput(setRusak, "gagalUjiL", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={rusak.gagalUjiP}
                              onChange={(e) =>
                                handleInput(setRusak, "gagalUjiP", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold">
                            {renderTotal(rusak.gagalUjiL, rusak.gagalUjiP)}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Pembacaan Chip</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={rusak.pembacaanChipL}
                              onChange={(e) =>
                                handleInput(setRusak, "pembacaanChipL", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min="0"
                              value={rusak.pembacaanChipP}
                              onChange={(e) =>
                                handleInput(setRusak, "pembacaanChipP", e.target.value)
                              }
                              className="text-center"
                            />
                          </TableCell>
                          <TableCell className="text-center font-bold">
                            {renderTotal(rusak.pembacaanChipL, rusak.pembacaanChipP)}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>

              {/* Summary and Actions */}
              <Card className="mb-6">
                <CardContent className="p-6">
                  <div className="grid md:grid-cols-4 gap-4 items-end">
                    <div>
                      <label className="block mb-2 font-semibold text-slate-700">
                        Catatan
                      </label>
                      <Input
                        type="text"
                        value={catatan}
                        onChange={(e) => setCatatan(e.target.value)}
                        placeholder="Masukkan catatan"
                      />
                    </div>

                    <div className="bg-emerald-500 text-white rounded-xl p-4 text-center">
                      <p className="text-sm opacity-90">Total Penerbitan</p>
                      <h2 className="text-3xl font-bold mt-1">{totalPenerbitan}</h2>
                    </div>

                    <div className="bg-red-500 text-white rounded-xl p-4 text-center">
                      <p className="text-sm opacity-90">Total Paspor Rusak</p>
                      <h2 className="text-3xl font-bold mt-1">{totalRusak}</h2>
                    </div>

                    <div className="bg-blue-600 text-white rounded-xl p-4 text-center">
                      <p className="text-sm opacity-90">Grand Total</p>
                      <h2 className="text-3xl font-bold mt-1">{grandTotal}</h2>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 mt-6">
                    <Button onClick={simpanLaporan} className="bg-blue-600 hover:bg-blue-700">
                      Simpan Laporan
                    </Button>

                    <Button onClick={resetForm} variant="secondary">
                      Reset
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Monthly Filter */}
              <Card className="mb-6">
                <CardContent className="p-6">
                  <div className="flex flex-wrap gap-4 items-end mb-6">
                    <div className="w-48">
                      <label className="block mb-2 font-semibold text-slate-700">
                        Filter Bulan
                      </label>
                      <Select value={filterBulan} onValueChange={setFilterBulan}>
                        <SelectTrigger>
                          <SelectValue placeholder="Semua Bulan" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Semua Bulan</SelectItem>
                          <SelectItem value="01">Januari</SelectItem>
                          <SelectItem value="02">Februari</SelectItem>
                          <SelectItem value="03">Maret</SelectItem>
                          <SelectItem value="04">April</SelectItem>
                          <SelectItem value="05">Mei</SelectItem>
                          <SelectItem value="06">Juni</SelectItem>
                          <SelectItem value="07">Juli</SelectItem>
                          <SelectItem value="08">Agustus</SelectItem>
                          <SelectItem value="09">September</SelectItem>
                          <SelectItem value="10">Oktober</SelectItem>
                          <SelectItem value="11">November</SelectItem>
                          <SelectItem value="12">Desember</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="block mb-2 font-semibold text-slate-700">
                        Filter Tahun
                      </label>
                      <Input
                        type="number"
                        value={filterTahun}
                        onChange={(e) => setFilterTahun(e.target.value)}
                        placeholder="2026"
                        className="w-32"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="bg-emerald-500 text-white rounded-2xl p-5 text-center">
                      <p className="text-sm opacity-90">Total Penerbitan</p>
                      <h2 className="text-3xl font-bold mt-2">{totalBulananPenerbitan}</h2>
                    </div>

                    <div className="bg-red-500 text-white rounded-2xl p-5 text-center">
                      <p className="text-sm opacity-90">Total Paspor Rusak</p>
                      <h2 className="text-3xl font-bold mt-2">{totalBulananRusak}</h2>
                    </div>

                    <div className="bg-blue-600 text-white rounded-2xl p-5 text-center">
                      <p className="text-sm opacity-90">Grand Total</p>
                      <h2 className="text-3xl font-bold mt-2">{totalBulananKeseluruhan}</h2>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}

          {/* Riwayat Laporan - Always visible when on riwayat tab */}
          {(activeMenu === "riwayat" || activeMenu === "dashboard") && (
            <Card className={activeMenu === "dashboard" ? "" : ""}>
              <CardHeader>
                <CardTitle className="text-xl">Riwayat Laporan</CardTitle>
              </CardHeader>
              <CardContent className="p-0 overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-blue-600">
                      <TableHead className="text-white font-semibold">Tanggal</TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        Penerbitan
                      </TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        Rusak
                      </TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        Total
                      </TableHead>
                      <TableHead className="text-white font-semibold">Catatan</TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        Aksi
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {laporanFilter.length > 0 ? (
                      laporanFilter.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.tanggal}</TableCell>
                          <TableCell className="text-center">{item.penerbitan}</TableCell>
                          <TableCell className="text-center">{item.rusak}</TableCell>
                          <TableCell className="text-center font-bold">{item.total}</TableCell>
                          <TableCell>{item.catatan || "-"}</TableCell>
                          <TableCell>
                            <div className="flex justify-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedLaporan(item)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => hapusLaporan(item.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                          Belum ada laporan
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Detail Modal */}
      <Dialog open={!!selectedLaporan} onOpenChange={() => setSelectedLaporan(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Detail Laporan Harian</DialogTitle>
            <p className="text-slate-500">Tanggal: {selectedLaporan?.tanggal}</p>
          </DialogHeader>

          {selectedLaporan && (
            <div className="grid lg:grid-cols-2 gap-6 mt-4">
              {/* Penerbitan Detail */}
              <div>
                <h3 className="text-lg font-bold text-blue-700 mb-4">Penerbitan Paspor</h3>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-blue-600">
                      <TableHead className="text-white">Jenis</TableHead>
                      <TableHead className="text-white text-center">L</TableHead>
                      <TableHead className="text-white text-center">P</TableHead>
                      <TableHead className="text-white text-center">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>Elektronik 10 Tahun</TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailPenerbitan?.elektronik10L || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailPenerbitan?.elektronik10P || 0}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {renderTotal(
                          selectedLaporan.detailPenerbitan?.elektronik10L,
                          selectedLaporan.detailPenerbitan?.elektronik10P
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Elektronik 5 Tahun</TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailPenerbitan?.elektronik5L || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailPenerbitan?.elektronik5P || 0}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {renderTotal(
                          selectedLaporan.detailPenerbitan?.elektronik5L,
                          selectedLaporan.detailPenerbitan?.elektronik5P
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Non Elektronik 10 Tahun</TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailPenerbitan?.nonelektronik10L || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailPenerbitan?.nonelektronik10P || 0}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {renderTotal(
                          selectedLaporan.detailPenerbitan?.nonelektronik10L,
                          selectedLaporan.detailPenerbitan?.nonelektronik10P
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Non Elektronik 5 Tahun</TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailPenerbitan?.nonelektronik5L || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailPenerbitan?.nonelektronik5P || 0}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {renderTotal(
                          selectedLaporan.detailPenerbitan?.nonelektronik5L,
                          selectedLaporan.detailPenerbitan?.nonelektronik5P
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              {/* Rusak Detail */}
              <div>
                <h3 className="text-lg font-bold text-red-700 mb-4">Paspor Rusak</h3>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-red-600">
                      <TableHead className="text-white">Kategori</TableHead>
                      <TableHead className="text-white text-center">L</TableHead>
                      <TableHead className="text-white text-center">P</TableHead>
                      <TableHead className="text-white text-center">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>Cacat Produksi</TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailRusak?.cacatProduksiL || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailRusak?.cacatProduksiP || 0}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {renderTotal(
                          selectedLaporan.detailRusak?.cacatProduksiL,
                          selectedLaporan.detailRusak?.cacatProduksiP
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Gagal Cetak</TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailRusak?.gagalCetakL || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailRusak?.gagalCetakP || 0}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {renderTotal(
                          selectedLaporan.detailRusak?.gagalCetakL,
                          selectedLaporan.detailRusak?.gagalCetakP
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Gagal Uji</TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailRusak?.gagalUjiL || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailRusak?.gagalUjiP || 0}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {renderTotal(
                          selectedLaporan.detailRusak?.gagalUjiL,
                          selectedLaporan.detailRusak?.gagalUjiP
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Pembacaan Chip</TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailRusak?.pembacaanChipL || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {selectedLaporan.detailRusak?.pembacaanChipP || 0}
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {renderTotal(
                          selectedLaporan.detailRusak?.pembacaanChipL,
                          selectedLaporan.detailRusak?.pembacaanChipP
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
