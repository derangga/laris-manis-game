# Laris Manis: privacy and consent

Draft 3, 1 January 2027. The texts that parents read, and a first look at the ministry's risk assessment. This is a draft, not legal advice. It covers sign-in and the cloud save. Co-op needs new texts when it comes.

## 1. Consent text, version 1

A parent sees this after signing in, before any star reaches the database. The words **Ketentuan** and **Privasi** link to `/ketentuan` and `/privasi`. On a small phone the text scrolls, and the box and the two buttons always stay visible. Nobody has accepted a text yet, so this is still version 1.

> **Untuk orang tua**
>
> Laris Manis adalah game berhitung untuk anak 7 sampai 10 tahun. Kalau Anda setuju, bintang anak disimpan di akun Anda dan bisa dilanjutkan di HP lain.
>
> **Yang kami simpan**
> - Email dan nomor akun Google Anda
> - Tokoh yang dipilih anak, Bimo atau Tala
> - Bintang di setiap tahap
> - Waktu Anda menyetujui halaman ini
>
> **Yang tidak kami simpan**
> - Nama asli, umur, foto, sekolah, atau suara anak
> - Jawaban anak saat bermain
>
> Anda bisa menghapus akun kapan saja di Pengaturan, lalu Untuk orang tua.
>
> Kalau Anda tidak setuju, anak tetap bisa bermain di HP ini.
>
> Baca Ketentuan dan Privasi.
>
> ☐ Saya orang tua atau wali anak ini. Saya setuju dengan Ketentuan, dan setuju data di atas disimpan.
>
> [Tidak setuju] [Setuju]

- The box is empty at first. **Setuju** works only after a tap on the box, and on a small phone only after the text was scrolled to the end.
- **Setuju** saves the version and the time, and creates the profile.
- **Tidak setuju** by a parent who never agreed deletes the parent at once and signs out. The game goes on as a guest, and the stars stay on the device.
- **Tidak setuju** to a new version signs out. The account and its stars stay, because one tap by a child must never delete stars. **Hapus akun** still deletes them.
- The screen for a newer text also has **Hapus akun**, for a parent who already has a profile. Deleting never needs agreeing first.
- A new version of this text asks every parent again.
- The text asks for no age.

## 2. Privacy page

The page is at `/privasi`, in plain Indonesian. It has these parts:

| Part | Says |
|---|---|
| Who we are | Dimas Rangga, a person and not a company, and contact@rangga.site |
| What we store and why | The table below |
| What we do not store | The list of the consent text, and also the child's birth date, the name, photo and password of the parent's Google account, and IP addresses in the account data |
| Without an account | A guest's stars stay on the device and are not sent to us |
| Stars on the device and in the account | How they are joined, as in [the system design](system-design.md), section 5 |
| Who sees it | Only us. Cloudflare stores it for us, and Google handles the sign-in. No ads, no sale, no analytics. |
| Where it is | On Cloudflare's servers, which can be outside Indonesia |
| How long | The table below |
| Your rights | See, correct and delete the data, and take back consent |
| Deleting | A parent deletes the account in Pengaturan, then Untuk orang tua. It works at once, needs nobody's approval and cannot be undone. Deleted data can stay in Cloudflare's automatic history for up to 7 or 30 days, depending on our plan. |
| Changes | We ask again before we store anything new |

| Data | Why | How long |
|---|---|---|
| Parent's email and Google ID | To sign in, and to contact the parent about the account | Until the account is deleted. 30 days if the parent never agrees. |
| Random IDs for the parent and the profile, and when each was made | To keep the data together, and to remove a parent who never agreed | As above |
| When and which consent text was accepted | To prove consent | Until the account is deleted |
| Bimo or Tala, stars on each stage, gold stars and when they were saved | To continue on another phone | Until the account is deleted |
| Session: a hashed token, the time of sign-in and the day it ends, with a cookie in the browser | To stay signed in | 90 days without use |
| Sign-in cookie | To finish the sign-in with Google | 15 minutes |
| Server logs: our code writes error names. Cloudflare can add details of the request, such as the IP address and the path, which can hold the profile ID. | To find problems | 7 days |

Without an account, everything stays on the device.

The page is written for the game with accounts, so it reaches players in the same deploy as sign-in.

## 3. Terms page

The page is at `/ketentuan`, in plain Indonesian. It is a plain page like `/privasi`, without the game. It has these parts:

| Part | Says |
|---|---|
| Who runs the game | Dimas Rangga, a person and not a company |
| Price | The game is free |
| Accounts | A parent signs in for a child. A child does not sign in alone. |
| Deleting the account | In Pengaturan, then Untuk orang tua, then Hapus akun |
| Changes | The game can change or stop |
| Contact | contact@rangga.site |

The owner reads and approves both pages before sign-in is public.

## 4. Risk assessment

Indonesia's ministry published the assessment form in [Kepmen Komdigi 142/2026](https://jdih.komdigi.go.id/index.php/produk_hukum/unduh/id/1009/t/keputusan%2Bmenteri%2Bkomunikasi%2Bdan%2Bdigital%2Bnomor%2B142%2Btahun%2B2026). I read it through an automatic summary on 24 December 2026, so check each point in the original.

How it works, according to that summary:

- Seven aspects, each with weighted questions. A feature that is present adds its weight.
- An aspect is high above 50%. One high aspect makes the whole product high risk.
- The result goes to the ministry within 3 working days after the assessment, with evidence. The ministry checks it within 14 days.

Our first estimate:

| Aspect | What the form looks at | In Laris Manis | Estimate |
|---|---|---|---|
| Contact with strangers | Child accounts recommended or found by strangers, direct messages, groups | No way to reach another player. Fill in this row again before co-op comes out. | Low |
| Harmful content | Pornography, violence, open interaction, ads | All content is ours. No uploads, no ads. | Low |
| Children as consumers | Offers, profiling, dark patterns, payments | Nothing to buy, no profiling | Low |
| Personal data | Privacy settings, public data, security, an impact assessment, a privacy notice, a data protection officer | Little data, nothing public. **We still need** an impact assessment and a named contact person. | Low, once these exist |
| Addiction | Endless content, autoplay, notifications, rewards, leaderboards, progress | No notifications, no leaderboard, no daily reward, no endless content. **But** stars, badges and a map are rewards and progress. | Needs care |
| Psychological harm | Excessive use, frightening content, use without a time limit | Kind endings and a no-timer mode. **But** nothing limits play time. | Needs care |
| Physical harm | Unlimited use, night notifications, volume, repeated movements | Short shifts and quiet sound. **But** nothing limits play time. | Needs care |

### Two additions that lower the risk

1. **A rest reminder.** After 30 minutes of play, Nenek says on the map: "Warungnya istirahat dulu, yuk. Minum air dan regangkan tangan." with the button **Oke**. It never interrupts a shift. The time counts only in memory and is not stored.
2. **No pressure to come back.** We never add daily rewards, streaks, notifications or limited-time events. This is a design rule now, not only a description.

## 5. Before accounts go public

- [ ] Read Kepmen 142/2026 and Permen 9/2026 in full, and fill in the form
- [ ] Send the risk assessment to the ministry
- [x] Decide who the operator is, a person or a company: Dimas Rangga, a person
- [ ] Write the data protection impact assessment
- [ ] Name the contact person for data protection

Two questions for a lawyer stay open. Sign-in does not wait for them:

- Is a Google sign-in plus this page enough proof that a parent agreed?
- May the data be stored outside Indonesia?
