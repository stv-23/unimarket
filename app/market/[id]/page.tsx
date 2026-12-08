"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import type { Product } from "@/lib/types";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import ConfirmModal from "@/components/ui/ConfirmModal";
import {
  IconArrowLeft,
  IconCheckCircle,
  IconMessage,
  IconShieldCheck,
  IconTrash,
} from "@/components/ui/Icons";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user: currentUser } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"sold" | "delete" | null>(null);

  useEffect(() => {
    if (!id) return;

    fetch(`/api/products/${id}`)
      .then((res) => {
        if (!res.ok) {
          router.replace("/market");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setProduct(data);
      })
      .catch(() => router.replace("/market"))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleContactSeller = async () => {
    if (!product) return;
    if (!currentUser) {
      router.push(`/auth/login?redirect=/market/${product.id}`);
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otherUserId: product.sellerId }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push(`/chat?id=${data.id}`);
      } else {
        toast.error(data.error || "No se pudo abrir la conversación");
      }
    } catch {
      toast.error("Error de conexión al iniciar el chat");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!product || !confirmAction) return;
    setActionLoading(true);

    try {
      if (confirmAction === "sold") {
        const res = await fetch(`/api/products/${product.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isSold: true }),
        });
        if (res.ok) {
          const updated = await res.json();
          setProduct(updated);
          toast.success("Producto marcado como vendido");
        } else {
          const data = await res.json();
          toast.error(data.error || "No se pudo actualizar el producto");
        }
      } else if (confirmAction === "delete") {
        const res = await fetch(`/api/products/${product.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          toast.success("Producto eliminado");
          router.push("/market");
        } else {
          const data = await res.json();
          toast.error(data.error || "No se pudo eliminar el producto");
        }
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="lg:grid lg:grid-cols-2 lg:gap-10">
          <div className="h-96 bg-card border border-border rounded-2xl animate-pulse" />
          <div className="space-y-4 mt-8 lg:mt-0">
            <div className="h-9 bg-card rounded-lg w-3/4 animate-pulse" />
            <div className="h-10 bg-card rounded-lg w-1/3 animate-pulse" />
            <div className="h-32 bg-card rounded-xl animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) return null;

  const isOwner = Boolean(currentUser && currentUser.id === product.sellerId);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-[calc(100vh-64px)]">
      <Link
        href="/market"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <IconArrowLeft className="w-4 h-4" />
        Volver al Mercado
      </Link>

      <div className="lg:grid lg:grid-cols-2 lg:gap-10 lg:items-start">
        {/* Product image */}
        <div className="relative w-full h-80 sm:h-[440px] bg-card rounded-2xl overflow-hidden border border-border shadow-xl">
          <Image
            src={product.imageUrl}
            alt={product.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className={`object-cover object-center ${product.isSold ? "grayscale opacity-75" : ""}`}
            priority
          />
          {product.isSold && (
            <div className="absolute top-4 right-4">
              <Badge variant="danger" className="text-sm px-3 py-1">
                Vendido
              </Badge>
            </div>
          )}
        </div>

        {/* Product details */}
        <div className="mt-8 lg:mt-0 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge variant="primary">{product.category.name}</Badge>
              <Badge variant={product.isSold ? "danger" : "success"}>
                {product.isSold ? "No disponible" : "Disponible"}
              </Badge>
              <span className="text-xs text-muted-foreground ml-auto">
                Publicado el {formatShortDate(product.createdAt)}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              {product.title}
            </h1>

            <p className="mt-3 text-3xl sm:text-4xl font-extrabold text-primary">
              {formatCurrency(product.price)}
            </p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Descripción
            </h2>
            <p className="text-sm sm:text-base text-foreground/90 whitespace-pre-line leading-relaxed break-words">
              {product.description}
            </p>
          </div>

          {/* Seller card */}
          <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4">
            <Avatar
              name={product.seller.name}
              src={product.seller.profilePicture}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Vendido por</p>
              <p className="text-base font-bold text-foreground truncate">{product.seller.name}</p>
              {product.seller.university && (
                <p className="text-xs text-primary truncate">{product.seller.university}</p>
              )}
            </div>
          </div>

          {/* Safety tip */}
          <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200 leading-relaxed">
            <IconShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <span>
              Consejo de seguridad: Coordina el encuentro en espacios públicos del campus y revisa el estado del producto antes de realizar el pago.
            </span>
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-2">
            {!isOwner && (
              <button
                type="button"
                disabled={product.isSold || actionLoading}
                onClick={handleContactSeller}
                className="w-full bg-primary rounded-xl py-4 px-6 flex items-center justify-center gap-2 text-base font-bold text-primary-foreground hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-primary transition-all shadow-lg shadow-blue-950/40 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <IconMessage className="w-5 h-5" />
                {product.isSold
                  ? "Producto vendido"
                  : actionLoading
                    ? "Abriendo chat..."
                    : "Contactar al vendedor"}
              </button>
            )}

            {isOwner && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-border">
                {!product.isSold ? (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setConfirmAction("sold")}
                    className="bg-emerald-600 rounded-xl py-3 px-5 flex items-center justify-center gap-2 text-sm font-bold text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
                  >
                    <IconCheckCircle className="w-4 h-4" />
                    Marcar como Vendido
                  </button>
                ) : (
                  <div className="bg-muted border border-border rounded-xl py-3 px-5 flex items-center justify-center text-sm font-medium text-muted-foreground">
                    Ya fue vendido
                  </div>
                )}

                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setConfirmAction("delete")}
                  className="bg-destructive rounded-xl py-3 px-5 flex items-center justify-center gap-2 text-sm font-bold text-destructive-foreground hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  <IconTrash className="w-4 h-4" />
                  Eliminar Producto
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction === "delete"
            ? "¿Eliminar este producto?"
            : "¿Marcar como vendido?"
        }
        description={
          confirmAction === "delete"
            ? "Esta publicación se eliminará permanentemente del mercado."
            : "El producto aparecerá como vendido y los demás estudiantes ya no podrán contactarte por él."
        }
        confirmLabel={confirmAction === "delete" ? "Sí, eliminar" : "Sí, marcar vendido"}
        variant={confirmAction === "delete" ? "danger" : "primary"}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmAction(null)}
      />
    </main>
  );
}
