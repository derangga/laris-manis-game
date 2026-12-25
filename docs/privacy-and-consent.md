# Laris Manis: privacy and consent

Draft 2, 24 December 2026. The texts that parents read, and a first look at the ministry's risk assessment. This is a draft for a lawyer, not legal advice.

## 1. Consent text, version 1

A parent sees this once after signing in, with a link to the full privacy page. At 844 x 390 it fits on one screen. At 640 x 360 the text scrolls, and the box and the two buttons always stay visible.

> **Untuk orang tua**
>
> Laris Manis adalah game berhitung untuk anak 7 sampai 10 tahun.
>
> **Yang kami simpan**
> - Email dan nomor akun Google Anda
> - Nama panggilan, gambar profil, dan tokoh yang dipilih anak
> - Bintang di setiap stage
>
> **Yang tidak kami simpan**
> - Nama asli, umur, foto, sekolah, atau suara anak
> - Jawaban dan kesalahan anak
>
> **Main bareng teman**
> Anak hanya bisa bermain dengan teman yang punya kode atau link. Mereka hanya bisa mengirim enam pesan siap pakai, tidak bisa mengetik.
>
> Anda bisa menghapus data kapan saja di Pengaturan, lalu Untuk orang tua.
>
> ☐ Saya orang tua atau wali anak ini, dan saya setuju data di atas disimpan.
>
> [Tidak setuju] [Setuju]

- The box is empty at first. **Setuju** works only after a tap on the box, and on a small phone only after the text was scrolled to the end.
- **Tidak setuju** signs out and opens the title. Solo play still works. The Worker deletes the parent row at once.
- A new version of this text asks every parent again.

## 2. Privacy page

The page is at `/privasi`, in plain Indonesian. It has these parts:

| Part | Says |
|---|---|
| Who we are | Dimas Rangga, a person and not a company, and contact@rangga.site |
| What we store and why | The table below |
| What we do not store | The same list as in the consent text |
| Who sees it | Only us. Cloudflare stores it for us, and Google handles the sign-in. No ads, no sale, no analytics. |
| Where it is | On Cloudflare's servers, which can be outside Indonesia |
| How long | The table below |
| Your rights | See, correct and delete the data, and take back consent |
| Deleting | A parent deletes one child or the whole account in Pengaturan, then Untuk orang tua. It works at once, needs nobody's approval and cannot be undone. Deleted data can stay in Cloudflare's automatic history for up to 7 or 30 days, depending on our plan. |
| Changes | We ask again before we store anything new |

| Data | Why | How long |
|---|---|---|
| Parent's email and Google ID | To sign in, and to contact the parent about the account | Until the account is deleted |
| When and which consent text was accepted | To prove consent | Until the account is deleted |
| Nickname, picture, Bimo or Tala, stars | To continue on another phone and to play together | Until the child or the account is deleted |
| Session | To stay signed in | 90 days without use |
| A running co-op game | To play together | Until the code closes and the stars are saved |
| Server logs with IDs and error names | To find problems | 7 days |

Without an account, everything stays on the device.

Step 1 has no accounts, so its page is shorter: it leaves out signing in, consent, co-op and deleting an account.

## 3. Risk assessment

Indonesia's ministry published the assessment form in [Kepmen Komdigi 142/2026](https://jdih.komdigi.go.id/index.php/produk_hukum/unduh/id/1009/t/keputusan%2Bmenteri%2Bkomunikasi%2Bdan%2Bdigital%2Bnomor%2B142%2Btahun%2B2026). I read it through an automatic summary on 24 December 2026, so check each point in the original.

How it works, according to that summary:

- Seven aspects, each with weighted questions. A feature that is present adds its weight.
- An aspect is high above 50%. One high aspect makes the whole product high risk.
- The result goes to the ministry within 3 working days after the assessment, with evidence. The ministry checks it within 14 days.

Our first estimate:

| Aspect | What the form looks at | In Laris Manis | Estimate |
|---|---|---|---|
| Contact with strangers | Child accounts recommended or found by strangers, direct messages, groups | No search, no public profile, no matchmaking. Code or link only, and the host accepts each friend. Six fixed messages. | Low |
| Harmful content | Pornography, violence, open interaction, ads | All content is ours. No uploads, no ads. | Low |
| Children as consumers | Offers, profiling, dark patterns, payments | Nothing to buy, no profiling | Low |
| Personal data | Privacy settings, public data, security, an impact assessment, a privacy notice, a data protection officer | Little data, nothing public. **We still need** an impact assessment and a named contact person. | Low, once these exist |
| Addiction | Endless content, autoplay, notifications, rewards, leaderboards, progress | No notifications, no leaderboard, no daily reward, no endless content. **But** stars, badges and a map are rewards and progress. | Needs care |
| Psychological harm | Excessive use, frightening content, use without a time limit | Kind endings and a no-timer mode. **But** nothing limits play time. | Needs care |
| Physical harm | Unlimited use, night notifications, volume, repeated movements | Short shifts and quiet sound. **But** nothing limits play time. | Needs care |

### Two additions that lower the risk

1. **A rest reminder.** After 30 minutes of play, Nenek says on the map: "Warungnya istirahat dulu, yuk. Minum air dan regangkan tangan." with the button **Oke**. It never interrupts a shift. The time counts only in memory and is not stored.
2. **No pressure to come back.** We never add daily rewards, streaks, notifications or limited-time events. This is a design rule now, not only a description.

## 4. Before step 2 starts

- [ ] Read Kepmen 142/2026 and Permen 9/2026 in full, and fill in the form
- [ ] Ask a lawyer: is a Google sign-in plus this page enough proof that a parent agreed?
- [ ] Ask a lawyer: may the data be stored outside Indonesia?
- [x] Decide who the operator is, a person or a company: Dimas Rangga, a person
- [ ] Write the data protection impact assessment
- [ ] Name the contact person for data protection
