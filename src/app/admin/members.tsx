/**
 * admin/members.tsx  (halaman DAFTAR MEMBER, alamat "/admin/members")
 * ------------------------------------------------------------------
 * Semua member + status membership-nya, dengan kolom pencarian
 * (nama atau nomor member).
 *
 * Konsep modul 2: useState untuk teks pencarian.
 *
 * NANTI (pengembangan admin): tombol tambah member, perpanjang manual
 * (bayar tunai di kasir), dan nonaktifkan member.
 */
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, View} from "react-native";
import { FadeInView } from "@/components/ui/FadeInView";
import { PressableScale } from "@/components/ui/PressableScale";
import { Screen } from "@/components/ui/Screen";
import { useGym } from "@/context/GymContext";
import { useTheme, useThemedStyles } from "@/context/ThemeContext";
import {
  createMember,
  deleteMember,
  fetchMembers,
  updateMember,
} from "@/services/membersService";
import { createStyles } from "@/styles/admin_styles";
import { createCommonStyles } from "@/styles/common_styles";
import { formatISODate } from "@/utils/dateHelpers";
import { getMembershipStatus } from "@/utils/gymHelpers";
import {Member} from "@/types/gym";

export default function AdminMembersScreen() {
  const router = useRouter();
  const s = useThemedStyles(createStyles);
  const common = useThemedStyles(createCommonStyles);
  const { colors } = useTheme();
  const { members: contextMembers, activeVisits } = useGym();

  const [members, setMembers] = useState<Member[]>(contextMembers);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");

  // Form modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [validUntil, setValidUntil] = useState("");

  const loadMembers = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchMembers();
      setMembers(data);
    } catch (err: any) {
      Alert.alert("Gagal memuat", err?.message ?? "Tidak bisa memuat member.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const openCreate = () => {
    setEditingMember(null);
    setName("");
    setEmail("");
    setCode("");
    setValidUntil(new Date().toISOString().slice(0, 10));
    setModalVisible(true);
  };

  const openEdit = (member: Member) => {
    setEditingMember(member);
    setName(member.name);
    setEmail(member.email);
    setCode(member.code);
    setValidUntil(member.validUntil);
    setModalVisible(true);
  };

  const handleSave = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();
    const cleanValidUntil = validUntil.trim();

    if (!cleanName || !cleanEmail || !cleanCode) {
      Alert.alert("Data kurang", "Nama, email, dan nomor member wajib diisi.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      Alert.alert("Email tidak valid", "Masukkan format email yang benar.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanValidUntil)) {
      Alert.alert("Tanggal tidak valid", "Gunakan format YYYY-MM-DD.");
      return;
    }

    try {
      setSaving(true);
      if (editingMember) {
        const updated = await updateMember(editingMember.id, {
          name: cleanName,
          email: cleanEmail,
          code: cleanCode,
          validUntil: cleanValidUntil,
        });
        setMembers((prev) =>
            prev.map((m) => (m.id === updated.id ? updated : m)),
        );
      } else {
        const created = await createMember({
          name: cleanName,
          email: cleanEmail,
          code: cleanCode,
          validUntil: cleanValidUntil,
        });
        setMembers((prev) => [...prev, created]);
      }
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert("Gagal menyimpan", err?.message ?? "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (member: Member) => {
    Alert.alert(
        "Hapus member",
        `Yakin ingin menghapus ${member.name} (${member.code})?`,
        [
          { text: "Batal", style: "cancel" },
          {
            text: "Hapus",
            style: "destructive",
            onPress: async () => {
              try {
                await deleteMember(member.id);
                setMembers((prev) => prev.filter((m) => m.id !== member.id));
              } catch (err: any) {
                Alert.alert("Gagal menghapus", err?.message ?? "Terjadi kesalahan.");
              }
            },
          },
        ],
    );
  };

  const keyword = query.trim().toLowerCase();
  const filtered = members.filter(
      (m) =>
          m.name.toLowerCase().includes(keyword) ||
          m.email.toLowerCase().includes(keyword) ||
          m.code.toLowerCase().includes(keyword),
  );

  return (
      <Screen>
        <FadeInView>
          <View style={common.card}>
            <View style={common.sectionHeader}>
              <Text style={common.sectionHeaderText}>
                DAFTAR MEMBER ({members.length})
              </Text>
              <PressableScale onPress={openCreate} style={common.primaryButton}>
                <Text style={common.primaryButtonText}>+ TAMBAH</Text>
              </PressableScale>
            </View>

            <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Cari nama, email, atau nomor member"
                placeholderTextColor={colors.textMuted}
                style={s.searchInput}
                autoCapitalize="none"
                autoCorrect={false}
            />

            {loading && <Text style={common.emptyText}>Memuat data...</Text>}

            {!loading && filtered.length === 0 && (
                <Text style={common.emptyText}>Member tidak ditemukan.</Text>
            )}

            {filtered.map((member) => {
              const status = getMembershipStatus(member.validUntil);
              const inGym = activeVisits.some((v) => v.memberId === member.id);
              return (
                  <View key={member.id} style={s.row}>
                    <View style={s.rowTextWrap}>
                      <Text style={s.rowTitle}>{member.name}</Text>
                      <Text style={s.rowSub}>
                        {member.code} · {member.email} · s/d{" "}
                        {formatISODate(member.validUntil)}
                      </Text>
                      <View
                          style={[
                            s.statusChip,
                            { backgroundColor: colors[status.colorKey] },
                          ]}
                      >
                        <Text style={s.statusChipText}>{status.label}</Text>
                      </View>
                    </View>

                    <View style={s.rowActions}>
                      {inGym && (
                          <View style={s.rowBadge}>
                            <Text style={s.rowBadgeText}>DI GYM</Text>
                          </View>
                      )}
                      <View style={s.actionBtnRow}>
                        <PressableScale
                          onPress={() => openEdit(member)}
                          style={s.editButton}
                        >
                          <Ionicons
                            name="create-outline"
                            size={13}
                            color={colors.text}
                          />
                          <Text style={s.editButtonText}>Edit</Text>
                        </PressableScale>
                        <PressableScale
                          onPress={() => handleDelete(member)}
                          style={s.deleteButton}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={13}
                            color={colors.white}
                          />
                          <Text style={s.deleteButtonText}>Hapus</Text>
                        </PressableScale>
                      </View>
                    </View>
                  </View>
              );
            })}
          </View>
        </FadeInView>

        <Modal
            visible={modalVisible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => setModalVisible(false)}
        >
          <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              style={{
                flex: 1,
                backgroundColor: "rgba(0, 0, 0, 0.55)",
                justifyContent: "center",
                alignItems: "center",
                padding: 16,
              }}
          >
            <View
                style={[
                  common.card,
                  {
                    width: "100%",
                    maxWidth: 440,
                    maxHeight: "88%",
                  },
                ]}
            >
              <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
              >
                <Text style={common.sectionHeaderText}>
                  {editingMember ? "EDIT MEMBER" : "TAMBAH MEMBER"}
                </Text>

                <View style={{ gap: 10 }}>
                  <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Nama lengkap"
                      placeholderTextColor={colors.textMuted}
                      style={s.searchInput}
                  />
                  <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="Email member"
                      placeholderTextColor={colors.textMuted}
                      style={s.searchInput}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                  />
                  <TextInput
                      value={code}
                      onChangeText={setCode}
                      placeholder="Nomor member / NIM (isi QR)"
                      placeholderTextColor={colors.textMuted}
                      style={s.searchInput}
                      autoCapitalize="none"
                      autoCorrect={false}
                  />
                  <TextInput
                      value={validUntil}
                      onChangeText={setValidUntil}
                      placeholder="Berlaku s/d (YYYY-MM-DD)"
                      placeholderTextColor={colors.textMuted}
                      style={s.searchInput}
                      autoCapitalize="none"
                  />
                </View>

                <View style={{ gap: 8, marginTop: 8 }}>
                  <PressableScale
                      onPress={handleSave}
                      disabled={saving}
                      style={common.primaryButton}
                  >
                    <Text style={common.primaryButtonText}>
                      {saving ? "MENYIMPAN..." : "SIMPAN"}
                    </Text>
                  </PressableScale>

                  <PressableScale
                      onPress={() => setModalVisible(false)}
                      disabled={saving}
                      style={common.secondaryButton}
                  >
                    <Text style={common.secondaryButtonText}>BATAL</Text>
                  </PressableScale>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        <PressableScale
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/admin")
            }
            style={common.secondaryButton}
        >
          <Text style={common.secondaryButtonText}>KEMBALI</Text>
        </PressableScale>
      </Screen>
  );
}