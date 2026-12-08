"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import ProductCard from "@/components/ProductCard";
import Avatar from "@/components/ui/Avatar";
import { formatShortDate } from "@/lib/utils/format";
import { IconEdit, IconMessage, IconPlusCircle } from "@/components/ui/Icons";
import type { Product } from "@/lib/types";

export default function ProfilePage() {
  const { user, loading: authLoading, setUser } = useAuth();
  const router = useRouter();

  const [activeProducts, setActiveProducts] = useState<Product[]>([]);
  const [soldProducts, setSoldProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth/login?redirect=/profile");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;

    fetch(`/api/products?sellerId=${user.id}&limit=48`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const products = (data?.products ?? []) as Product[];
        setActiveProducts(products.filter((p) => !p.isSold));
        setSoldProducts(products.filter((p) => p.isSold));
      })
      .catch(() => undefined)
      .finally(() => setLoadingProducts(false));
  }, [user]);

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      setDeleteError("Por favor ingresa tu contraseña");
      return;
    }

    setIsDeleting(true);
    setDeleteError("");

    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });

      const data = await res.json();
      if (res.ok) {
        if (typeof window !== "undefined") localStorage.removeItem("user");
        setUser(null);
        toast.success("Cuenta eliminada exitosamente");
        router.push("/");
      } else {
        setDeleteError(data.error || "No se pudo eliminar la cuenta");
      }
    } catch {
      setDeleteError("Error de conexión al eliminar la cuenta");
    } finally {
      setIsDeleting(false);
    }
  };

  if (authLoading || !user) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 bg-card border border-border rounded-2xl animate-pulse" />
      </main>
    );
  }

  return (
    <>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-[calc(100vh-64px)] space-y-10">
        {/* Profile summary card */}
        <section className="bg-card shadow-xl border border-border rounded-2xl overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-muted/20 border-b border-border">
            <div className="flex items-center gap-4">
              <Avatar name={user.name} src={user.profilePicture} size="lg" />
              <div>
                <h1 className="text-2xl font-extrabold text-foreground">{user.name}</h1>
                <p className="text-sm text-muted-foreground">{user.email}</p>
                {user.university && (
                  <p className="text-xs font-medium text-primary mt-1">{user.university}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/profile/edit"
                className="inline-flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-xl hover:bg-slate-700 text-sm font-medium transition-colors"
              >
                <IconEdit className="w-4 h-4" />
                Editar Perfil
              </Link>
              <Link
                href="/market/create"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-xl hover:bg-blue-600 text-sm font-semibold transition-colors shadow-lg shadow-blue-950/40"
              >
                <IconPlusCircle className="w-4 h-4" />
                Vender Producto
              </Link>
              <Link
                href="/chat"
                className="inline-flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl hover:bg-emerald-700 text-sm font-semibold transition-colors"
              >
                <IconMessage className="w-4 h-4" />
                Mensajes
              </Link>
            </div>
          </div>

          <dl className="divide-y divide-border">
            {user.birthDate && (
              <div className="px-6 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-8">
                <dt className="text-sm font-medium text-muted-foreground">Fecha de nacimiento</dt>
                <dd className="mt-1 text-sm text-foreground sm:mt-0 sm:col-span-2">
                  {formatShortDate(user.birthDate)}
                </dd>
              </div>
            )}
            <div className="px-6 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-8">
              <dt className="text-sm font-medium text-muted-foreground">Biografía</dt>
              <dd className="mt-1 text-sm text-foreground sm:mt-0 sm:col-span-2 whitespace-pre-wrap leading-relaxed">
                {user.bio || "Aún no has agregado una biografía."}
              </dd>
            </div>
          </dl>

          {/* Danger Zone */}
          <div className="bg-destructive/5 px-6 py-5 sm:px-8 border-t border-destructive/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-destructive">Zona de Peligro</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Eliminar tu cuenta borra permanentemente tus publicaciones y conversaciones.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="bg-destructive text-destructive-foreground px-4 py-2 rounded-xl hover:bg-red-600 text-sm font-semibold transition-colors self-start sm:self-auto"
            >
              Eliminar Cuenta
            </button>
          </div>
        </section>

        {/* Active products */}
        <section>
          <h2 className="text-xl font-bold mb-5 text-foreground flex items-center gap-2.5">
            <span className="w-1.5 h-6 bg-primary rounded-full" />
            Mis Publicaciones Activas ({activeProducts.length})
          </h2>

          {loadingProducts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2].map((i) => (
                <div key={i} className="h-72 bg-card border border-border rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : activeProducts.length === 0 ? (
            <div className="bg-card p-8 rounded-2xl border border-border text-center text-muted-foreground text-sm">
              No tienes productos activos en venta actualmente.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {activeProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Sold products */}
        <section>
          <h2 className="text-xl font-bold mb-5 text-muted-foreground flex items-center gap-2.5">
            <span className="w-1.5 h-6 bg-slate-600 rounded-full" />
            Historial de Ventas ({soldProducts.length})
          </h2>

          {soldProducts.length === 0 ? (
            <div className="bg-card p-8 rounded-2xl border border-border text-center text-muted-foreground text-sm">
              Aún no tienes ventas registradas.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {soldProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>

      {showDeleteModal && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-destructive">¿Eliminar tu cuenta?</h3>
            <p className="text-sm text-muted-foreground mt-2 mb-5">
              Esta acción es <strong>permanente</strong>. Todos tus datos, publicaciones y mensajes serán eliminados.
            </p>

            <div className="mb-5">
              <label
                htmlFor="delete-password"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Confirma tu contraseña
              </label>
              <input
                id="delete-password"
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-input border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-destructive text-foreground text-sm"
                placeholder="Ingresa tu contraseña"
                disabled={isDeleting}
              />
              {deleteError && <p className="mt-2 text-xs text-destructive">{deleteError}</p>}
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletePassword("");
                  setDeleteError("");
                }}
                disabled={isDeleting}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-xl hover:bg-slate-700 text-sm font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="px-4 py-2 bg-destructive text-destructive-foreground rounded-xl hover:bg-red-600 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {isDeleting ? "Eliminando..." : "Eliminar Cuenta"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
