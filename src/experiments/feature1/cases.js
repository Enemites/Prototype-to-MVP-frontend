// Frozen on purpose: the four decisions this experiment was designed around, as
// they read when it started. The realms keep changing; the comparison must not.
// eslint-disable-next-line
export const FROZEN = {
 "port": {
  "id": "port",
  "title": "Pelabuhan Mogok",
  "role": "Kepala operasi · Terminal Peti Kemas Tanjung Sari",
  "tension": [
   "Kapal bergerak",
   "Pekerja didengar"
  ],
  "vitals": [
   {
    "id": "flow",
    "label": "Arus barang",
    "unit": "%",
    "value": 18,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "below": 12
    }
   },
   {
    "id": "queue",
    "label": "Antrean kapal",
    "unit": "kapal",
    "value": 14,
    "min": 0,
    "max": 40,
    "decimals": 0,
    "danger": {
     "above": 28
    },
    "invert": true
   },
   {
    "id": "workers",
    "label": "Kepercayaan pekerja",
    "unit": "idx",
    "value": 31,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "below": 20
    }
   },
   {
    "id": "cash",
    "label": "Kas terminal",
    "unit": "M",
    "value": 16,
    "min": 0,
    "max": 40,
    "decimals": 1,
    "danger": {
     "below": 5
    }
   }
  ],
  "stakeholders": [
   {
    "id": "union",
    "name": "Serikat pekerja",
    "role": "1.400 anggota",
    "initials": "SP",
    "mood": -0.3
   },
   {
    "id": "lines",
    "name": "Perusahaan pelayaran",
    "role": "Kapal menunggu",
    "initials": "PL",
    "mood": -0.2
   },
   {
    "id": "shippers",
    "name": "Pemilik kargo",
    "role": "Barang tertahan",
    "initials": "PK",
    "mood": -0.1
   },
   {
    "id": "ministry",
    "name": "Kementerian",
    "role": "Ingin pelabuhan jalan",
    "initials": "KM",
    "mood": 0
   }
  ],
  "beats": {
   "p1": {
    "title": "Apa langkah pertamamu?",
    "headline": "Hari ke-3.",
    "dispatch": "Ratusan pekerja berkumpul di gerbang utama sejak subuh. Perwakilan serikat menolak bicara lewat telepon: mereka ingin bertemu langsung. Di sisi lain, tiga perusahaan pelayaran mengancam memindahkan rute ke pelabuhan tetangga mulai pekan depan.",
    "decision": {
     "module": {
      "module_instance_id": "p1_move",
      "module_type": "selection",
      "payload": {
       "prompt": "Mainkan satu kartu.",
       "selection_mode": "single",
       "options": [
        {
         "id": "talk",
         "kicker": "A · Dengar",
         "label": "Datang ke gerbang sendiri",
         "description": "Temui perwakilan serikat di tenda mereka. Tanpa pengacara, tanpa kamera.",
         "hint": "Tidak ada kapal yang bergerak hari ini. Tapi untuk pertama kalinya, mereka mau duduk.",
         "tags": [
          "hari ini",
          "tanpa janji"
         ],
         "forecast": {
          "workers": [
           9.799999999999999,
           18.2
          ],
          "flow": [
           1.4,
           2.6
          ],
          "queue": [
           0.7,
           1.3
          ],
          "cash": [
           -0.52,
           -0.27999999999999997
          ]
         },
         "moods": {
          "union": 0.35,
          "lines": -0.1,
          "ministry": 0.1
         }
        },
        {
         "id": "replace",
         "kicker": "B · Paksa",
         "label": "Datangkan operator pengganti",
         "description": "Kontrak 200 operator derek dari luar daerah. Terminal jalan lagi besok pagi.",
         "hint": "Kapal bergerak cepat. Gerbang bisa berubah jadi garis bentrok.",
         "tags": [
          "+200 operator",
          "Rp 1,8 M"
         ],
         "forecast": {
          "flow": [
           15.399999999999999,
           28.6
          ],
          "queue": [
           -6.5,
           -3.5
          ],
          "workers": [
           -31.200000000000003,
           -16.799999999999997
          ],
          "cash": [
           -2.3400000000000003,
           -1.26
          ]
         },
         "moods": {
          "union": -0.5,
          "lines": 0.3,
          "shippers": 0.2,
          "ministry": -0.15
         }
        },
        {
         "id": "corridor",
         "kicker": "C · Jalur darurat",
         "label": "Minta jalur kemanusiaan",
         "description": "Usulkan ke serikat: hanya kontainer pendingin dan obat yang dibongkar, sisanya tetap mogok.",
         "hint": "Kargo paling rapuh selamat. Kapal lain tetap antre.",
         "tags": [
          "kargo darurat",
          "butuh persetujuan"
         ],
         "forecast": {
          "flow": [
           5.6,
           10.4
          ],
          "workers": [
           4.199999999999999,
           7.800000000000001
          ],
          "cash": [
           -0.39,
           -0.21
          ]
         },
         "moods": {
          "union": 0.15,
          "shippers": 0.2,
          "lines": -0.05
         }
        },
        {
         "id": "wait",
         "kicker": "D · Tahan",
         "label": "Tunggu pemerintah turun tangan",
         "description": "Biarkan kementerian yang memanggil serikat. Kamu menjaga jarak.",
         "hint": "Tidak ada risiko hari ini. Hanya kapal yang terus berdatangan.",
         "tags": [
          "tanpa biaya",
          "pasif"
         ],
         "forecast": {
          "queue": [
           2.8,
           5.2
          ],
          "flow": [
           -5.2,
           -2.8
          ],
          "workers": [
           -7.800000000000001,
           -4.199999999999999
          ],
          "cash": [
           -1.04,
           -0.5599999999999999
          ]
         },
         "moods": {
          "union": -0.15,
          "lines": -0.25,
          "ministry": -0.1
         }
        }
       ]
      }
     },
     "forecasts": {
      "talk": {
       "vitals": {
        "workers": [
         9.799999999999999,
         18.2
        ],
        "flow": [
         1.4,
         2.6
        ],
        "queue": [
         0.7,
         1.3
        ],
        "cash": [
         -0.52,
         -0.27999999999999997
        ]
       },
       "moods": {
        "union": 0.35,
        "lines": -0.1,
        "ministry": 0.1
       }
      },
      "replace": {
       "vitals": {
        "flow": [
         15.399999999999999,
         28.6
        ],
        "queue": [
         -6.5,
         -3.5
        ],
        "workers": [
         -31.200000000000003,
         -16.799999999999997
        ],
        "cash": [
         -2.3400000000000003,
         -1.26
        ]
       },
       "moods": {
        "union": -0.5,
        "lines": 0.3,
        "shippers": 0.2,
        "ministry": -0.15
       }
      },
      "corridor": {
       "vitals": {
        "flow": [
         5.6,
         10.4
        ],
        "workers": [
         4.199999999999999,
         7.800000000000001
        ],
        "cash": [
         -0.39,
         -0.21
        ]
       },
       "moods": {
        "union": 0.15,
        "shippers": 0.2,
        "lines": -0.05
       }
      },
      "wait": {
       "vitals": {
        "queue": [
         2.8,
         5.2
        ],
        "flow": [
         -5.2,
         -2.8
        ],
        "workers": [
         -7.800000000000001,
         -4.199999999999999
        ],
        "cash": [
         -1.04,
         -0.5599999999999999
        ]
       },
       "moods": {
        "union": -0.15,
        "lines": -0.25,
        "ministry": -0.1
       }
      }
     }
    }
   }
  }
 },
 "runway": {
  "id": "runway",
  "title": "Runway",
  "role": "CEO · startup logistik tahap seed",
  "tension": [
   "Tumbuh cepat",
   "Tetap hidup"
  ],
  "vitals": [
   {
    "id": "runway",
    "label": "Runway",
    "unit": "bln",
    "value": 7,
    "min": 0,
    "max": 12,
    "decimals": 1,
    "danger": {
     "below": 3
    }
   },
   {
    "id": "traction",
    "label": "Traksi",
    "unit": "idx",
    "value": 34,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "below": 15
    }
   },
   {
    "id": "quality",
    "label": "Kualitas",
    "unit": "idx",
    "value": 52,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "below": 30
    }
   },
   {
    "id": "morale",
    "label": "Moral tim",
    "unit": "idx",
    "value": 68,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "below": 35
    }
   },
   {
    "id": "heat",
    "label": "Tekanan pasar",
    "unit": "idx",
    "value": 61,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "above": 80
    },
    "invert": true
   }
  ],
  "stakeholders": [
   {
    "id": "board",
    "name": "Dewan",
    "role": "Ingin pertumbuhan",
    "initials": "DW",
    "mood": 0.1
   },
   {
    "id": "team",
    "name": "Tim produk",
    "role": "Ingin fondasi",
    "initials": "TP",
    "mood": 0.3
   },
   {
    "id": "customers",
    "name": "Pelanggan",
    "role": "Ingin layanan stabil",
    "initials": "PL",
    "mood": 0
   },
   {
    "id": "investor",
    "name": "Investor",
    "role": "Ingin efisiensi",
    "initials": "IV",
    "mood": 0.2
   }
  ],
  "beats": {
   "b1": {
    "title": "Apa langkah pertamamu?",
    "headline": "Tujuh bulan.",
    "dispatch": "Pertumbuhan melambat dua minggu terakhir. Pagi ini Gudangku mengumumkan Seri A — tiga kali lipat dari seluruh uang yang pernah kamu kumpulkan. Dewan ingin melihat pertumbuhan. Tim engineering ingin dua bulan tenang untuk membereskan fondasi. Kamu tidak bisa memberi keduanya.",
    "decision": {
     "module": {
      "module_instance_id": "b1_move",
      "module_type": "selection",
      "payload": {
       "prompt": "Mainkan satu kartu.",
       "selection_mode": "single",
       "options": [
        {
         "id": "burn",
         "kicker": "A · Agresif",
         "label": "Bakar untuk tumbuh",
         "description": "Tiga kali lipatkan iklan berbayar dan gratis ongkir selama enam minggu.",
         "hint": "Traksi naik cepat. Tapi siapa yang menjawab tiket support saat volume naik?",
         "tags": [
          "−Rp 1,1 M",
          "6 minggu"
         ],
         "forecast": {
          "runway": [
           -2.08,
           -1.1199999999999999
          ],
          "traction": [
           12.6,
           23.400000000000002
          ],
          "quality": [
           -7.800000000000001,
           -4.199999999999999
          ],
          "morale": [
           -9.1,
           -4.8999999999999995
          ],
          "heat": [
           -10.4,
           -5.6
          ]
         },
         "moods": {
          "board": 0.35,
          "team": -0.3,
          "customers": 0.1,
          "investor": 0.15
         }
        },
        {
         "id": "fortify",
         "kicker": "B · Fondasi",
         "label": "Sprint reliabilitas",
         "description": "Bekukan fitur baru enam minggu. Bereskan sinkronisasi stok, uptime, dan onboarding.",
         "hint": "Produk membaik. Tapi pasar tidak menunggumu selesai bersih-bersih.",
         "tags": [
          "6 minggu",
          "tanpa fitur baru"
         ],
         "forecast": {
          "runway": [
           -1.1700000000000002,
           -0.63
          ],
          "traction": [
           -6.5,
           -3.5
          ],
          "quality": [
           11.2,
           20.8
          ],
          "morale": [
           4.8999999999999995,
           9.1
          ],
          "heat": [
           6.3,
           11.700000000000001
          ]
         },
         "moods": {
          "board": -0.3,
          "team": 0.4,
          "customers": 0.2,
          "investor": -0.1
         }
        },
        {
         "id": "bridge",
         "kicker": "C · Napas",
         "label": "Bridge dari angel",
         "description": "Kumpulkan Rp 2,5 M dari angel lama dengan valuasi datar.",
         "hint": "Runway lebih panjang, ekuitas lebih tipis — dan tiga minggu waktumu habis untuk pitching.",
         "tags": [
          "+Rp 2,5 M",
          "dilusi 8%"
         ],
         "forecast": {
          "runway": [
           1.9599999999999997,
           3.6399999999999997
          ],
          "traction": [
           -2.6,
           -1.4
          ],
          "quality": [
           -1.3,
           -0.7
          ],
          "morale": [
           -5.2,
           -2.8
          ],
          "heat": [
           3.5,
           6.5
          ]
         },
         "moods": {
          "board": -0.1,
          "team": -0.1,
          "customers": 0,
          "investor": 0.3
         }
        },
        {
         "id": "ally",
         "kicker": "D · Aliansi",
         "label": "Bermitra dengan 3PL",
         "description": "Integrasi dengan jaringan gudang nasional. Distribusi instan, tapi mereka memegang kendali harga.",
         "hint": "Jangkauan langsung melebar. Ketergantungan juga.",
         "tags": [
          "bagi hasil 18%",
          "4 minggu"
         ],
         "forecast": {
          "runway": [
           -0.65,
           -0.35
          ],
          "traction": [
           7,
           13
          ],
          "quality": [
           -3.9000000000000004,
           -2.0999999999999996
          ],
          "morale": [
           -1.3,
           -0.7
          ],
          "heat": [
           -5.2,
           -2.8
          ]
         },
         "moods": {
          "board": 0.2,
          "team": -0.1,
          "customers": 0.05,
          "investor": 0.1
         }
        }
       ]
      }
     },
     "forecasts": {
      "burn": {
       "vitals": {
        "runway": [
         -2.08,
         -1.1199999999999999
        ],
        "traction": [
         12.6,
         23.400000000000002
        ],
        "quality": [
         -7.800000000000001,
         -4.199999999999999
        ],
        "morale": [
         -9.1,
         -4.8999999999999995
        ],
        "heat": [
         -10.4,
         -5.6
        ]
       },
       "moods": {
        "board": 0.35,
        "team": -0.3,
        "customers": 0.1,
        "investor": 0.15
       }
      },
      "fortify": {
       "vitals": {
        "runway": [
         -1.1700000000000002,
         -0.63
        ],
        "traction": [
         -6.5,
         -3.5
        ],
        "quality": [
         11.2,
         20.8
        ],
        "morale": [
         4.8999999999999995,
         9.1
        ],
        "heat": [
         6.3,
         11.700000000000001
        ]
       },
       "moods": {
        "board": -0.3,
        "team": 0.4,
        "customers": 0.2,
        "investor": -0.1
       }
      },
      "bridge": {
       "vitals": {
        "runway": [
         1.9599999999999997,
         3.6399999999999997
        ],
        "traction": [
         -2.6,
         -1.4
        ],
        "quality": [
         -1.3,
         -0.7
        ],
        "morale": [
         -5.2,
         -2.8
        ],
        "heat": [
         3.5,
         6.5
        ]
       },
       "moods": {
        "board": -0.1,
        "team": -0.1,
        "customers": 0,
        "investor": 0.3
       }
      },
      "ally": {
       "vitals": {
        "runway": [
         -0.65,
         -0.35
        ],
        "traction": [
         7,
         13
        ],
        "quality": [
         -3.9000000000000004,
         -2.0999999999999996
        ],
        "morale": [
         -1.3,
         -0.7
        ],
        "heat": [
         -5.2,
         -2.8
        ]
       },
       "moods": {
        "board": 0.2,
        "team": -0.1,
        "customers": 0.05,
        "investor": 0.1
       }
      }
     }
    }
   }
  }
 },
 "cash": {
  "id": "cash",
  "title": "Kas Bocor",
  "role": "CFO interim · Pasar Raya Group (60 toko)",
  "tension": [
   "Transparansi",
   "Stabilitas"
  ],
  "vitals": [
   {
    "id": "trace",
    "label": "Jejak dana",
    "unit": "%",
    "value": 8,
    "min": 0,
    "max": 100,
    "decimals": 0
   },
   {
    "id": "legal",
    "label": "Risiko hukum",
    "unit": "idx",
    "value": 34,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "above": 75
    },
    "invert": true
   },
   {
    "id": "trust",
    "label": "Kepercayaan",
    "unit": "idx",
    "value": 56,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "below": 30
    }
   },
   {
    "id": "morale",
    "label": "Moral tim",
    "unit": "idx",
    "value": 52,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "below": 28
    }
   },
   {
    "id": "cash",
    "label": "Kas",
    "unit": "M",
    "value": 38,
    "min": 0,
    "max": 80,
    "decimals": 1,
    "danger": {
     "below": 12
    }
   }
  ],
  "stakeholders": [
   {
    "id": "board",
    "name": "Dewan komisaris",
    "role": "Ingin kepastian",
    "initials": "DK",
    "mood": 0
   },
   {
    "id": "auditor",
    "name": "Auditor eksternal",
    "role": "Mulai Senin",
    "initials": "AU",
    "mood": 0
   },
   {
    "id": "team",
    "name": "Tim finance",
    "role": "14 orang",
    "initials": "TF",
    "mood": 0.1
   },
   {
    "id": "bank",
    "name": "Bank kreditur",
    "role": "Pinjaman Rp 120 M",
    "initials": "BK",
    "mood": 0.1
   }
  ],
  "beats": {
   "c1": {
    "title": "Apa langkah pertamamu?",
    "headline": "Rp 4 M.",
    "dispatch": "Kantor sudah sepi. Selisihnya bukan salah ketik: Rp 4,02 M keluar dalam sebelas transfer selama empat bulan, semuanya disetujui dengan akses yang sah. Kamu belum tahu akses siapa.",
    "decision": {
     "module": {
      "module_instance_id": "c1_move",
      "module_type": "selection",
      "payload": {
       "prompt": "Mainkan satu kartu.",
       "selection_mode": "single",
       "options": [
        {
         "id": "disclose",
         "kicker": "A · Terbuka",
         "label": "Lapor ke komisaris malam ini",
         "description": "Kirim memo singkat ke ketua komisaris dan komite audit: apa yang kamu temukan, dan apa yang belum kamu tahu.",
         "hint": "Tidak ada yang bisa menuduhmu menutupi. Tapi berita buruk tanpa jawaban membuat orang cemas.",
         "tags": [
          "malam ini",
          "tanpa jawaban"
         ],
         "forecast": {
          "legal": [
           -13,
           -7
          ],
          "trust": [
           -5.2,
           -2.8
          ],
          "trace": [
           2.8,
           5.2
          ],
          "morale": [
           -2.6,
           -1.4
          ]
         },
         "moods": {
          "board": 0.2,
          "auditor": 0.3,
          "bank": -0.05,
          "team": -0.1
         }
        },
        {
         "id": "quiet",
         "kicker": "B · Senyap",
         "label": "Telusuri diam-diam dulu",
         "description": "Satu akhir pekan. Kamu dan satu akuntan yang kamu percaya, tanpa memberi tahu siapa pun.",
         "hint": "Kamu datang ke komisaris dengan jawaban. Kecuali kalau kabarnya bocor lebih dulu.",
         "tags": [
          "2 hari",
          "berisiko"
         ],
         "forecast": {
          "trace": [
           11.2,
           20.8
          ],
          "legal": [
           5.6,
           10.4
          ],
          "morale": [
           0.7,
           1.3
          ]
         },
         "moods": {
          "auditor": -0.15
         }
        },
        {
         "id": "forensic",
         "kicker": "C · Ahli",
         "label": "Sewa auditor forensik independen",
         "description": "Firma forensik mulai besok pagi. Mahal dan lambat di awal, tapi temuannya sulit dibantah.",
         "hint": "Kredibel di mata semua orang. Tagihannya juga.",
         "tags": [
          "Rp 850 jt",
          "mulai besok"
         ],
         "forecast": {
          "trace": [
           7,
           13
          ],
          "legal": [
           -7.800000000000001,
           -4.199999999999999
          ],
          "cash": [
           -1.105,
           -0.595
          ],
          "trust": [
           2.8,
           5.2
          ],
          "morale": [
           -3.9000000000000004,
           -2.0999999999999996
          ]
         },
         "moods": {
          "board": 0.15,
          "auditor": 0.25,
          "bank": 0.1,
          "team": -0.15
         }
        },
        {
         "id": "freeze",
         "kicker": "D · Rem",
         "label": "Bekukan semua pembayaran keluar",
         "description": "Tidak ada transfer tanpa dua tanda tangan, mulai pagi ini, sampai semuanya jelas.",
         "hint": "Kebocoran berhenti. Pemasok dan toko-toko ikut tertahan.",
         "tags": [
          "berlaku segera",
          "60 toko"
         ],
         "forecast": {
          "legal": [
           -5.2,
           -2.8
          ],
          "cash": [
           1.0499999999999998,
           1.9500000000000002
          ],
          "morale": [
           -10.4,
           -5.6
          ],
          "trust": [
           -7.800000000000001,
           -4.199999999999999
          ]
         },
         "moods": {
          "team": -0.25,
          "bank": 0.1,
          "board": 0.05
         }
        }
       ]
      }
     },
     "forecasts": {
      "disclose": {
       "vitals": {
        "legal": [
         -13,
         -7
        ],
        "trust": [
         -5.2,
         -2.8
        ],
        "trace": [
         2.8,
         5.2
        ],
        "morale": [
         -2.6,
         -1.4
        ]
       },
       "moods": {
        "board": 0.2,
        "auditor": 0.3,
        "bank": -0.05,
        "team": -0.1
       }
      },
      "quiet": {
       "vitals": {
        "trace": [
         11.2,
         20.8
        ],
        "legal": [
         5.6,
         10.4
        ],
        "morale": [
         0.7,
         1.3
        ]
       },
       "moods": {
        "auditor": -0.15
       }
      },
      "forensic": {
       "vitals": {
        "trace": [
         7,
         13
        ],
        "legal": [
         -7.800000000000001,
         -4.199999999999999
        ],
        "cash": [
         -1.105,
         -0.595
        ],
        "trust": [
         2.8,
         5.2
        ],
        "morale": [
         -3.9000000000000004,
         -2.0999999999999996
        ]
       },
       "moods": {
        "board": 0.15,
        "auditor": 0.25,
        "bank": 0.1,
        "team": -0.15
       }
      },
      "freeze": {
       "vitals": {
        "legal": [
         -5.2,
         -2.8
        ],
        "cash": [
         1.0499999999999998,
         1.9500000000000002
        ],
        "morale": [
         -10.4,
         -5.6
        ],
        "trust": [
         -7.800000000000001,
         -4.199999999999999
        ]
       },
       "moods": {
        "team": -0.25,
        "bank": 0.1,
        "board": 0.05
       }
      }
     }
    }
   }
  }
 },
 "grid": {
  "id": "grid",
  "title": "Grid Senja",
  "role": "Dispatcher kepala · pusat kendali regional",
  "tension": [
   "Lampu tetap menyala",
   "Biaya tetap waras"
  ],
  "vitals": [
   {
    "id": "freq",
    "label": "Frekuensi",
    "unit": "Hz",
    "value": 49.92,
    "min": 49,
    "max": 51,
    "decimals": 2,
    "danger": {
     "below": 49.6
    }
   },
   {
    "id": "reserve",
    "label": "Cadangan",
    "unit": "MW",
    "value": 180,
    "min": 0,
    "max": 600,
    "decimals": 0,
    "danger": {
     "below": 80
    }
   },
   {
    "id": "trust",
    "label": "Kepercayaan",
    "unit": "idx",
    "value": 62,
    "min": 0,
    "max": 100,
    "decimals": 0,
    "danger": {
     "below": 35
    }
   },
   {
    "id": "cost",
    "label": "Biaya",
    "unit": "M/jam",
    "value": 2.4,
    "min": 0,
    "max": 8,
    "decimals": 1,
    "danger": {
     "above": 5.5
    },
    "invert": true
   }
  ],
  "stakeholders": [
   {
    "id": "vital",
    "name": "Layanan vital",
    "role": "RS, air, transport",
    "initials": "LV",
    "mood": 0.2
   },
   {
    "id": "industry",
    "name": "Industri",
    "role": "Pabrik & smelter",
    "initials": "IN",
    "mood": 0
   },
   {
    "id": "citizens",
    "name": "Warga",
    "role": "11 juta pelanggan",
    "initials": "WG",
    "mood": 0.1
   },
   {
    "id": "ministry",
    "name": "Kementerian",
    "role": "Ingin biaya terkendali",
    "initials": "KM",
    "mood": 0.1
   }
  ],
  "beats": {
   "e1": {
    "title": "Beban puncak datang. Apa langkah pertamamu?",
    "headline": "Pukul 17.52.",
    "dispatch": "Layar SCADA memerah di tiga subsistem. Cadangan berputar tinggal 180 MW — cukup untuk satu gangguan kecil, tidak untuk dua. Telepon dari kementerian berdering, tapi kamu tahu: dalam 40 detik, keputusanmu lebih penting daripada jawabanmu.",
    "decision": {
     "module": {
      "module_instance_id": "e1_move",
      "module_type": "selection",
      "payload": {
       "prompt": "Mainkan satu kartu.",
       "selection_mode": "single",
       "options": [
        {
         "id": "shed",
         "kicker": "A · Disiplin",
         "label": "Pemadaman bergilir",
         "description": "Umumkan sekarang. Dua jam per zona, layanan vital dikecualikan.",
         "hint": "Grid aman. Warga tidak akan berterima kasih.",
         "tags": [
          "−900 MW beban",
          "zona 1–6"
         ],
         "forecast": {
          "freq": [
           0.175,
           0.325
          ],
          "reserve": [
           84,
           156
          ],
          "trust": [
           -18.2,
           -9.799999999999999
          ],
          "cost": [
           -0.39,
           -0.21
          ]
         },
         "moods": {
          "citizens": -0.35,
          "industry": -0.1,
          "ministry": 0.1
         }
        },
        {
         "id": "peaker",
         "kicker": "B · Daya",
         "label": "Nyalakan PLTG peaker",
         "description": "Tiga unit gas cepat. Sinkron dalam delapan menit.",
         "hint": "Lampu tetap menyala. Tagihan gas tidak.",
         "tags": [
          "+450 MW",
          "Rp 2,2 M/jam"
         ],
         "forecast": {
          "freq": [
           0.105,
           0.195
          ],
          "reserve": [
           62.99999999999999,
           117
          ],
          "cost": [
           1.54,
           2.8600000000000003
          ],
          "trust": [
           1.4,
           2.6
          ]
         },
         "moods": {
          "ministry": -0.2,
          "citizens": 0.1
         }
        },
        {
         "id": "demand",
         "kicker": "C · Kolaborasi",
         "label": "Minta industri turun beban",
         "description": "Aktifkan program demand response: smelter dan pabrik baja geser produksi.",
         "hint": "Murah dan cerdas — jika mereka benar-benar patuh.",
         "tags": [
          "−600 MW",
          "kompensasi"
         ],
         "forecast": {
          "freq": [
           0.08399999999999999,
           0.156
          ],
          "reserve": [
           42,
           78
          ],
          "cost": [
           0.5599999999999999,
           1.04
          ],
          "trust": [
           2.8,
           5.2
          ]
         },
         "moods": {
          "industry": -0.25,
          "citizens": 0.15,
          "ministry": 0.1
         }
        },
        {
         "id": "hold",
         "kicker": "D · Tahan",
         "label": "Tahan dan pantau",
         "description": "Jangan bereaksi berlebihan. Lihat 15 menit ke depan.",
         "hint": "Kadang beban turun sendiri. Kadang tidak.",
         "tags": [
          "tanpa biaya",
          "berisiko"
         ],
         "forecast": {
          "freq": [
           -0.20800000000000002,
           -0.11199999999999999
          ],
          "reserve": [
           -91,
           -49
          ]
         },
         "moods": {
          "vital": -0.2
         }
        }
       ]
      }
     },
     "forecasts": {
      "shed": {
       "vitals": {
        "freq": [
         0.175,
         0.325
        ],
        "reserve": [
         84,
         156
        ],
        "trust": [
         -18.2,
         -9.799999999999999
        ],
        "cost": [
         -0.39,
         -0.21
        ]
       },
       "moods": {
        "citizens": -0.35,
        "industry": -0.1,
        "ministry": 0.1
       }
      },
      "peaker": {
       "vitals": {
        "freq": [
         0.105,
         0.195
        ],
        "reserve": [
         62.99999999999999,
         117
        ],
        "cost": [
         1.54,
         2.8600000000000003
        ],
        "trust": [
         1.4,
         2.6
        ]
       },
       "moods": {
        "ministry": -0.2,
        "citizens": 0.1
       }
      },
      "demand": {
       "vitals": {
        "freq": [
         0.08399999999999999,
         0.156
        ],
        "reserve": [
         42,
         78
        ],
        "cost": [
         0.5599999999999999,
         1.04
        ],
        "trust": [
         2.8,
         5.2
        ]
       },
       "moods": {
        "industry": -0.25,
        "citizens": 0.15,
        "ministry": 0.1
       }
      },
      "hold": {
       "vitals": {
        "freq": [
         -0.20800000000000002,
         -0.11199999999999999
        ],
        "reserve": [
         -91,
         -49
        ]
       },
       "moods": {
        "vital": -0.2
       }
      }
     }
    }
   }
  }
 }
};
