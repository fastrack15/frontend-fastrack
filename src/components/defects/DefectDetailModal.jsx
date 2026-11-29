import { useState } from "react";
import Swal from "sweetalert2";
import { getStoredUser } from "../../services/authServices";
import { canManageDefect } from "../../utils/permission";
import {
  approvePendingPhoto,
  declinePendingPhoto,
} from "../../services/approvalServices";
import { deletePhoto } from "../../services/photoServices";
import { formatDate, formatDateWithDay } from "../../utils/formatDate";
import { getPhotoUrl } from "../../utils/getPhotoUrl";
import PhotoFrame from "../../components/layout/PhotoFrame";
import DefectLocationMap from "./DefectLocationMap";
import LocationPickerModal from "./LocationPickerModal";
import { getRemainingDay } from "../../utils/getRemainingDay";
import Modal, { ModalBody, ModalHeader } from "../ui/Modal";
import { badgeError, btnPrimary } from "../ui/styles";

const TONES = {
  info: "bg-brand-25 border-brand-100 text-brand-500",
  warning: "bg-warning-50 border-warning-100 text-warning-600",
  success: "bg-success-50 border-success-100 text-success-600",
};

function InfoCard({ tone, icon, title, children }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 ${TONES[tone]}`}
    >
      <span className="mt-0.5 text-lg" aria-hidden="true">
        <i className={icon} />
      </span>
      <div className="min-w-0">
        <p className="text-base font-semibold text-gray-800">{title}</p>
        <p className="wrap-anywhere text-sm text-gray-600">{children}</p>
      </div>
    </div>
  );
}

function DefectDetailModal({
  defect,
  onLocationSaved,
  onApprovalHandled,
  onClose,
}) {
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [photoDeleteBusy, setPhotoDeleteBusy] = useState(false);
  const user = getStoredUser();
  const canApprove = canManageDefect(user?.role);

  if (!defect) return null;

  const isPendingApproval = Boolean(
    defect.approved_id && defect.path_approved && !defect.path_perbaikan,
  );

  const handleApproval = async (action) => {
    if (!isPendingApproval || !canApprove || approvalBusy) return;
    const isApprove = action === "approve";
    const confirmation = await Swal.fire({
      title: isApprove ? "Approve foto perbaikan?" : "Decline foto perbaikan?",
      text: isApprove
        ? "Foto akan dipindahkan ke dokumentasi perbaikan dan ditautkan ke data defect."
        : "Foto pending dan file fotonya akan dihapus.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: isApprove ? "Approve" : "Decline",
      cancelButtonText: "Batal",
      confirmButtonColor: isApprove ? "#16a34a" : "#dc2626",
    });
    if (!confirmation.isConfirmed) return;

    setApprovalBusy(true);
    try {
      const result = isApprove
        ? await approvePendingPhoto(defect.approved_id)
        : await declinePendingPhoto(defect.approved_id);

      const updated = isApprove
        ? {
            data_id: result.data_id,
            photo_perbaikan: result.photo_perbaikan,
            path_perbaikan: defect.path_approved,
            nama_perbaikan: defect.nama_approved,
            created_perbaikan: defect.created_approved,
            approved_id: null,
            path_approved: null,
            nama_approved: null,
            created_approved: null,
            approved_file_unique: null,
            id_data_defect: null,
          }
        : {
            data_id: result.data_id,
            approved_id: null,
            path_approved: null,
            nama_approved: null,
            created_approved: null,
            approved_file_unique: null,
            id_data_defect: null,
          };

      onApprovalHandled?.(updated);
      Swal.fire({
        icon: "success",
        title: isApprove ? "Foto disetujui" : "Foto ditolak",
        text: isApprove
          ? "Foto perbaikan berhasil disimpan."
          : "Foto pending berhasil dihapus.",
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Approval photo action failed:", error);
      Swal.fire({
        icon: "error",
        title: "Gagal",
        text:
          error.response?.data?.message ||
          error.message ||
          "Action foto gagal.",
      });
    } finally {
      setApprovalBusy(false);
    }
  };

  const handleDeletePhoto = async (type) => {
    if (!canApprove || photoDeleteBusy) return;
    const isProgress = type === "progress";
    const path = isProgress ? defect.path_progress : defect.path_perbaikan;
    if (!path) return;
    const confirmation = await Swal.fire({
      title: isProgress ? "Hapus foto progress?" : "Hapus foto perbaikan?",
      text: "Foto dan record dokumentasinya akan dihapus secara permanen.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Hapus foto",
      cancelButtonText: "Batal",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;
    setPhotoDeleteBusy(true);
    try {
      await deletePhoto(defect.data_id, type);
      const updated = isProgress
        ? {
            data_id: defect.data_id,
            photo_progress: null,
            path_progress: null,
            nama_progress: null,
            created_progress: null,
          }
        : {
            data_id: defect.data_id,
            photo_perbaikan: null,
            path_perbaikan: null,
            nama_perbaikan: null,
            created_perbaikan: null,
          };
      onApprovalHandled?.(updated);
      Swal.fire({
        icon: "success",
        title: "Foto dihapus",
        text: "Foto berhasil dihapus.",
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Photo delete failed:", error);
      Swal.fire({
        icon: "error",
        title: "Gagal",
        text:
          error.response?.data?.message ||
          error.message ||
          "Gagal menghapus foto.",
      });
    } finally {
      setPhotoDeleteBusy(false);
    }
  };

  const hasCoordinates =
    defect?.latitude !== null &&
    defect?.latitude !== undefined &&
    String(defect?.latitude).trim() !== "" &&
    defect?.longitude !== null &&
    defect?.longitude !== undefined &&
    String(defect?.longitude).trim() !== "" &&
    Number.isFinite(Number(defect?.latitude)) &&
    Number.isFinite(Number(defect?.longitude)) &&
    Number(defect.latitude) >= -90 &&
    Number(defect.latitude) <= 90 &&
    Number(defect.longitude) >= -180 &&
    Number(defect.longitude) <= 180;

  return (
    <>
      <Modal
        size="xl"
        labelledBy="detailDefectTitle"
        onBackdropClick={showLocationPicker ? undefined : onClose}
        onEscape={showLocationPicker ? undefined : onClose}
      >
        <ModalHeader
          id="detailDefectTitle"
          title="Detail Defect"
          aside={<span className={badgeError}>ID : {defect.data_id}</span>}
          onClose={onClose}
        />

        <ModalBody>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <PhotoFrame
              title="Foto Defect"
              name={defect.nama_defect}
              date={formatDate(defect.created_defect)}
              url={getPhotoUrl(defect.path_defect)}
            />

            <PhotoFrame
              title="Foto Progress"
              name={defect.nama_progress}
              date={formatDate(defect.created_progress)}
              url={getPhotoUrl(defect.path_progress)}
              canDelete={
                canApprove && Boolean(defect.path_progress) && !photoDeleteBusy
              }
              onDelete={() => handleDeletePhoto("progress")}
            />

            <PhotoFrame
              title="Foto Perbaikan"
              name={defect.nama_perbaikan || defect.nama_approved}
              date={formatDate(
                defect.created_perbaikan || defect.created_approved,
              )}
              url={getPhotoUrl(defect.path_perbaikan || defect.path_approved)}
              approved={isPendingApproval}
              canApprove={canApprove && isPendingApproval && !approvalBusy}
              onApprove={() => handleApproval("approve")}
              onDecline={() => handleApproval("decline")}
              canDelete={
                canApprove &&
                Boolean(defect.path_perbaikan) &&
                !isPendingApproval &&
                !photoDeleteBusy
              }
              onDelete={() => handleDeletePhoto("perbaikan")}
            />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              {!hasCoordinates && (
                <div className="flex h-full min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={() => setShowLocationPicker(true)}
                  >
                    <i
                      className="fa-solid fa-location-dot"
                      aria-hidden="true"
                    />
                    Tambah Lokasi
                  </button>
                  <p className="mt-2 text-sm text-gray-500">
                    Koordinat lokasi defect belum tersedia.
                  </p>
                </div>
              )}

              {hasCoordinates && (
                <DefectLocationMap
                  latitude={defect.latitude}
                  longitude={defect.longitude}
                />
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-3">
              <InfoCard tone="info" icon="fa-solid fa-calendar" title="Target">
                {formatDateWithDay(defect.target)}
              </InfoCard>
              <InfoCard
                tone="warning"
                icon="fa-solid fa-clock"
                title="Sisa Hari"
              >
                {getRemainingDay(defect)}
              </InfoCard>
              <InfoCard
                tone="success"
                icon="fa-solid fa-bookmark"
                title="Keterangan"
              >
                {defect.keterangan ?? "-"}
              </InfoCard>
            </div>
          </div>
        </ModalBody>
      </Modal>

      <LocationPickerModal
        defect={showLocationPicker ? defect : null}
        onClose={() => setShowLocationPicker(false)}
        onSaved={(updated) => {
          onLocationSaved?.(updated);
          setShowLocationPicker(false);
        }}
      />
    </>
  );
}

export default DefectDetailModal;
