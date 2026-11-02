"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Save, Upload } from "lucide-react";
import { saveMemberOverride, type MemberEditableFields } from "@/lib/data/member-overrides";
import type { MajorIndustry, Member, MemberStatus, RoleName } from "@/types/domain";

const roles: RoleName[] = ["主催", "事務局長", "幹事", "幹事候補", "役員", "支部サポーター", "準役員", "一般会員"];
const majorIndustries: MajorIndustry[] = ["サービス業（飲食・美容など）", "保険・建築業", "IT・販売業", "その他"];

export function MemberEditForm({ member }: { member: Member }) {
  const merged = member;
  const baseline = useRef<MemberEditableFields>(member);
  const [basic, setBasic] = useState({ memberNo: member.memberNo, name: member.name, kana: member.kana, company: member.company, bio: member.bio, status: member.status, isVisible: member.isVisible });
  const [profileImageUrl, setProfileImageUrl] = useState(merged.profileImageUrl);
  const [position, setPosition] = useState<RoleName>(merged.position);
  const [isTableLeader, setIsTableLeader] = useState(merged.isTableLeader);
  const [industry, setIndustry] = useState(merged.industry);
  const [majorIndustry, setMajorIndustry] = useState<MajorIndustry>(merged.majorIndustry);
  const [facebookUrl, setFacebookUrl] = useState(merged.facebookUrl);
  const [instagramUrl, setInstagramUrl] = useState(merged.instagramUrl);
  const [websiteUrl, setWebsiteUrl] = useState(merged.websiteUrl);
  const [saved, setSaved] = useState(false);
  const [imageError, setImageError] = useState("");
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || isProcessingImage) return;
    setIsSaving(true);
    try {
      if (!basic.name.trim()) throw new Error("氏名を入力してください。");
      const values = { ...basic, memberNo: basic.memberNo.trim(), name: basic.name.trim(), profileImageUrl, position, isTableLeader, industry, majorIndustry, facebookUrl, instagramUrl, websiteUrl };
      const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== baseline.current[key as keyof MemberEditableFields])) as Partial<MemberEditableFields>;
      await saveMemberOverride(member.id, changes);
      baseline.current = values;
      setSaved(true);
      setImageError("");
    } catch (error) {
      setSaved(false);
      setImageError(error instanceof Error ? error.message : "保存できませんでした。別の写真を選ぶか、より小さい画像をお試しください。");
    } finally {
      setIsSaving(false);
    }
  }

  async function uploadProfileImage(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageError("画像ファイルを選択してください。");
      return;
    }

    setIsProcessingImage(true);
    setImageError("");
    setSaved(false);

    try {
      const dataUrl = await resizeImageAsDataUrl(file);
      setProfileImageUrl(dataUrl);
    } catch {
      setImageError("画像を読み込めませんでした。JPEG、PNG、WebP形式の写真をお試しください。");
    } finally {
      setIsProcessingImage(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <aside className="rounded border border-slate-200 bg-white p-5 shadow-soft">
        <Image
          src={profileImageUrl || "/images/member-1.svg"}
          alt={member.name}
          width={260}
          height={260}
          className="aspect-square w-full rounded object-cover"
          unoptimized
        />
        <label className="focus-ring mt-3 flex cursor-pointer items-center justify-center gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-deep hover:bg-snow">
          <Upload size={16} />
          {isProcessingImage ? "画像を処理中..." : "写真をアップロード"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isProcessingImage || isSaving}
            onChange={(event) => uploadProfileImage(event.target.files?.[0])}
            className="sr-only"
          />
        </label>
        <p className="mt-2 text-xs leading-5 text-slate-500">JPEG・PNG・WebPに対応。選択後に「保存する」を押してください。</p>
        <p className="mt-4 text-xs font-bold text-forest">会員No.{basic.memberNo}</p>
        <h2 className="mt-1 text-2xl font-black text-deep">{member.name}</h2>
        <p className="mt-1 text-sm text-slate-600">{member.email}</p>
      </aside>

      <form onSubmit={save} onChange={() => setSaved(false)} className="rounded border border-slate-200 bg-white p-5 shadow-soft">
        {saved && <p className="mb-4 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm font-bold text-forest">保存しました。会員紹介ページへ反映されます。</p>}
        {imageError && <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{imageError}</p>}
        <fieldset disabled={isSaving} className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2"><span className="text-sm font-bold text-slate-600">会員番号</span><input required maxLength={40} value={basic.memberNo} onChange={e => setBasic(current => ({ ...current, memberNo: e.target.value }))} className="focus-ring rounded border border-slate-200 px-3 py-3" /></label>
          {([['name','氏名'],['kana','フリガナ'],['company','会社名／屋号'],['bio','紹介文']] as const).map(([key,label]) => <label key={key} className="grid gap-2"><span className="text-sm font-bold text-slate-600">{label}</span><input required={key === "name"} value={basic[key]} onChange={e => setBasic(current => ({ ...current, [key]: e.target.value }))} className="focus-ring rounded border border-slate-200 px-3 py-3" /></label>)}
          <label className="grid gap-2"><span className="text-sm font-bold text-slate-600">在籍状態</span><select value={basic.status} onChange={e => setBasic(current => ({ ...current, status: e.target.value as MemberStatus }))} className="focus-ring rounded border border-slate-200 px-3 py-3">{["在籍", "休会", "退会"].map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="flex items-center gap-3"><input type="checkbox" checked={basic.isVisible} onChange={e => setBasic(current => ({ ...current, isVisible: e.target.checked }))} />公開の会員紹介に表示する</label>
          <label className="grid gap-2">
            <span className="text-sm font-bold text-slate-600">写真URL</span>
            <input
              value={profileImageUrl.startsWith("data:") ? "アップロードした画像" : profileImageUrl}
              onChange={(e) => {
                setProfileImageUrl(e.target.value);
                setSaved(false);
              }}
              readOnly={profileImageUrl.startsWith("data:")}
              className="focus-ring rounded border border-slate-200 px-3 py-3 read-only:bg-slate-50 read-only:text-slate-500"
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-bold text-slate-600">役職</span>
            <select value={position} onChange={(e) => setPosition(e.target.value as RoleName)} className="focus-ring rounded border border-slate-200 px-3 py-3">
              {roles.map((role) => <option key={role}>{role}</option>)}
            </select>
          </label>
          <label className="grid gap-2 md:col-span-2">
            <span className="text-sm font-bold text-slate-600">業種</span>
            <input value={industry} onChange={(e) => setIndustry(e.target.value)} className="focus-ring rounded border border-slate-200 px-3 py-3" />
          </label>
          <label className="grid gap-2 md:col-span-2">
            <span className="text-sm font-bold text-slate-600">大業種</span>
            <select value={majorIndustry} onChange={(e) => setMajorIndustry(e.target.value as MajorIndustry)} className="focus-ring rounded border border-slate-200 px-3 py-3">
              {majorIndustries.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-bold text-slate-600">Facebook URL</span>
            <input value={facebookUrl} onChange={(e) => setFacebookUrl(e.target.value)} className="focus-ring rounded border border-slate-200 px-3 py-3" />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-bold text-slate-600">Instagram URL</span>
            <input value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} className="focus-ring rounded border border-slate-200 px-3 py-3" />
          </label>
          <label className="grid gap-2 md:col-span-2">
            <span className="text-sm font-bold text-slate-600">ホームページ URL</span>
            <input value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} className="focus-ring rounded border border-slate-200 px-3 py-3" />
          </label>
          <label className="flex items-center gap-3 rounded border border-slate-200 bg-snow p-4 md:col-span-2">
            <input type="checkbox" checked={isTableLeader} onChange={(e) => setIsTableLeader(e.target.checked)} className="h-5 w-5" />
            <span className="font-bold text-deep">テーブルリーダー権限あり</span>
          </label>
        </fieldset>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" disabled={isSaving || isProcessingImage} className="focus-ring inline-flex items-center gap-2 rounded bg-forest px-5 py-3 text-sm font-bold text-white disabled:opacity-50">
            <Save size={18} />
            {isSaving ? "保存中..." : "保存する"}
          </button>
          <Link href="/admin/members" className="focus-ring rounded border border-slate-200 px-5 py-3 text-sm font-bold">一覧へ戻る</Link>
        </div>
      </form>
    </div>
  );
}

function resizeImageAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const source = new window.Image();

      source.onload = () => {
        const maxSize = 800;
        const scale = Math.min(1, maxSize / Math.max(source.naturalWidth, source.naturalHeight));
        const width = Math.max(1, Math.round(source.naturalWidth * scale));
        const height = Math.max(1, Math.round(source.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Canvas is not available"));
          return;
        }

        canvas.width = width;
        canvas.height = height;
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
        context.drawImage(source, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };

      source.onerror = () => reject(new Error("Image could not be loaded"));
      source.src = String(reader.result);
    };

    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
