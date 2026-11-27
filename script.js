
const API_URL = "https://www.themealdb.com/api/json/v1/1/";

const kataKunciKue = [
    "cake",
    "cookie",
    "brownie",
    "cupcake",
    "muffin",
    "cheesecake",
    "sponge cake",
    "tart"
];

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const recipeList = document.getElementById("recipeList");
const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");
const randomBtn = document.getElementById("randomBtn");

const recipeModal = document.getElementById("recipeModal");
const modalTitle = document.getElementById("modalTitle");
const modalContent = document.getElementById("modalContent");
const closeModal = document.getElementById("closeModal");

const btnIndonesia = document.getElementById("btnIndonesia");
const btnEnglish = document.getElementById("btnEnglish");

let semuaResep = [];
let resepTerpilih = [];
let bahasaAktif = localStorage.getItem("bahasaKueKita") || "id";
let resepDetailAktif = null;
let filterAktif = "all";

// MENGATUR BAHASA WEBSITE
function ubahBahasa(bahasa) {
    bahasaAktif = bahasa;

    document.documentElement.lang = bahasa;

    document.querySelectorAll("[data-id][data-en]").forEach(elemen => {
        elemen.textContent = bahasa === "id"
            ? elemen.dataset.id
            : elemen.dataset.en;
    });

    searchInput.placeholder = bahasa === "id"
        ? "Cari resep kue..."
        : "Search cake recipes...";

    btnIndonesia.classList.toggle("active", bahasa === "id");
    btnEnglish.classList.toggle("active", bahasa === "en");

    localStorage.setItem("bahasaKueKita", bahasa);

    if (resepDetailAktif) {
        tampilkanDetailResep(resepDetailAktif);
    }

    tampilkanResep(resepTerpilih);
}

btnIndonesia.addEventListener("click", () => {
    ubahBahasa("id");
});

btnEnglish.addEventListener("click", () => {
    ubahBahasa("en");
});


// MENERJEMAHKAN TEKS DENGAN MYMEMORY
const cacheTerjemahan = {};

async function terjemahkanTeks(teks) {
    if (!teks || teks.trim() === "") return teks;

    if (bahasaAktif === "en") return teks;

    if (cacheTerjemahan[teks]) {
        return cacheTerjemahan[teks];
    }

    try {
        const bagian = [];
        let potongan = "";

        const kata = teks.split(/(\s+)/);

        for (const item of kata) {
            if (
                new TextEncoder().encode(potongan + item).length > 450 &&
                potongan !== ""
            ) {
                bagian.push(potongan);
                potongan = item;
            } else {
                potongan += item;
            }
        }

        if (potongan) bagian.push(potongan);

        let hasilTerjemahan = "";

        for (const bagianTeks of bagian) {
            const url =
                "https://api.mymemory.translated.net/get?q=" +
                encodeURIComponent(bagianTeks) +
                "&langpair=en|id";

            const response = await fetch(url);
            const data = await response.json();

            if (data.responseStatus === 200) {
                hasilTerjemahan += data.responseData.translatedText;
            } else {
                hasilTerjemahan += bagianTeks;
            }
        }

        cacheTerjemahan[teks] = hasilTerjemahan;

        return hasilTerjemahan;

    } catch (error) {
        console.log("Gagal menerjemahkan:", error);
        return teks;
    }
}


// MENGAMBIL RESEP DARI API
async function ambilResep(keyword) {
    try {
        const response = await fetch(
            API_URL + "search.php?s=" + encodeURIComponent(keyword)
        );

        const data = await response.json();

        return data.meals || [];

    } catch (error) {
        console.log("Gagal mengambil resep:", error);
        return [];
    }
}


// MENGAMBIL SEMUA RESEP
async function ambilSemuaResep() {
    loading.classList.remove("hidden");
    errorMessage.classList.add("hidden");

    try {
        const hasil = await Promise.all(
            kataKunciKue.map(keyword => ambilResep(keyword))
        );

        semuaResep = [];

        hasil.flat().forEach(resep => {
            const sudahAda = semuaResep.some(
                item => item.idMeal === resep.idMeal
            );

            if (!sudahAda) {
                semuaResep.push(resep);
            }
        });

        loading.classList.add("hidden");

        if (semuaResep.length === 0) {
            tampilkanPesanKosong();
            return;
        }

        filterResep("all");

    } catch (error) {
        loading.classList.add("hidden");
        tampilkanError();
    }
}


// MENAMPILKAN PESAN JIKA RESEP TIDAK ADA
function tampilkanPesanKosong() {
    recipeList.innerHTML = `
        <p class="col-span-full text-center text-gray-500 py-10">
            ${bahasaAktif === "id"
                ? "Resep tidak ditemukan."
                : "No recipes found."}
        </p>
    `;
}


// MENAMPILKAN ERROR
function tampilkanError() {
    errorMessage.textContent = bahasaAktif === "id"
        ? "Terjadi kesalahan saat mengambil resep. Silakan coba lagi."
        : "An error occurred while fetching recipes. Please try again.";

    errorMessage.classList.remove("hidden");
}


// MENAMPILKAN KARTU RESEP
function tampilkanResep(data) {
    resepTerpilih = data;

    recipeList.innerHTML = "";

    if (data.length === 0) {
        tampilkanPesanKosong();
        return;
    }

    data.forEach(resep => {
        const card = document.createElement("div");

        card.className = "recipe-card";

        const gambar = document.createElement("img");
        gambar.src = resep.strMealThumb;
        gambar.alt = resep.strMeal;
        gambar.loading = "lazy";

        const isi = document.createElement("div");
        isi.className = "p-5";

        const judul = document.createElement("h3");
        judul.className = "text-xl font-bold mb-4";
        judul.textContent = resep.strMeal;

        const tombol = document.createElement("button");
        tombol.className =
            "bg-[#6B3E2E] text-white px-6 py-3 rounded-full hover:bg-[#89533E] transition";

        tombol.textContent = bahasaAktif === "id"
            ? "Lihat Resep"
            : "View Recipe";

        tombol.addEventListener("click", () => {
            getRecipeDetail(resep.idMeal);
        });

        isi.appendChild(judul);
        isi.appendChild(tombol);

        card.appendChild(gambar);
        card.appendChild(isi);

        recipeList.appendChild(card);
    });
}


// FILTER RESEP
function filterResep(kategori) {
    filterAktif = kategori;

    let hasil = semuaResep;

    if (kategori !== "all") {
        hasil = semuaResep.filter(resep => {
            const nama = resep.strMeal.toLowerCase();

            if (kategori === "brownie") {
                return nama.includes("brownie");
            }

            if (kategori === "cookie") {
                return nama.includes("cookie") ||
                       nama.includes("biscuit");
            }

            if (kategori === "cake") {
                return nama.includes("cake") ||
                       nama.includes("sponge");
            }

            if (kategori === "cupcake") {
                return nama.includes("cupcake");
            }

            if (kategori === "other") {
                return !nama.includes("brownie") &&
                       !nama.includes("cookie") &&
                       !nama.includes("biscuit") &&
                       !nama.includes("cake") &&
                       !nama.includes("sponge") &&
                       !nama.includes("cupcake");
            }

            return true;
        });
    }

    document.querySelectorAll(".filter-btn").forEach(tombol => {
        tombol.classList.toggle(
            "active",
            tombol.dataset.filter === kategori
        );
    });

    tampilkanResep(hasil);
}


// EVENT FILTER
document.querySelectorAll(".filter-btn").forEach(tombol => {
    tombol.addEventListener("click", () => {
        filterResep(tombol.dataset.filter);
    });
});


// PENCARIAN RESEP
searchForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const keyword = searchInput.value.trim();

    if (keyword === "") {
        filterResep("all");
        return;
    }

    loading.classList.remove("hidden");
    recipeList.innerHTML = "";
    errorMessage.classList.add("hidden");

    const hasil = await ambilResep(keyword);

    loading.classList.add("hidden");

    if (hasil.length === 0) {
        tampilkanPesanKosong();
    } else {
        tampilkanResep(hasil);
    }
});


// RESEP ACAK
randomBtn.addEventListener("click", () => {
    if (semuaResep.length === 0) return;

    const nomor = Math.floor(Math.random() * semuaResep.length);

    getRecipeDetail(semuaResep[nomor].idMeal);
});


// MENGAMBIL DETAIL RESEP
async function getRecipeDetail(id) {
    modalContent.innerHTML = `
        <p class="text-center py-10">
            ${bahasaAktif === "id"
                ? "Memuat detail resep..."
                : "Loading recipe details..."}
        </p>
    `;

    recipeModal.classList.remove("hidden");
    recipeModal.classList.add("flex");

    try {
        const response = await fetch(API_URL + "lookup.php?i=" + id);
        const data = await response.json();

        if (data.meals) {
            resepDetailAktif = data.meals[0];
            tampilkanDetailResep(resepDetailAktif);
        }

    } catch (error) {
        modalContent.innerHTML = `
            <p class="text-red-500 text-center">
                ${bahasaAktif === "id"
                    ? "Gagal mengambil detail resep."
                    : "Failed to load recipe details."}
            </p>
        `;
    }
}


// MENAMPILKAN DETAIL RESEP
async function tampilkanDetailResep(resep) {
    modalTitle.textContent = resep.strMeal;

    modalContent.innerHTML = `
        <p class="text-center py-5">
            ${bahasaAktif === "id"
                ? "Sedang menerjemahkan resep..."
                : "Loading recipe..."}
        </p>
    `;

    const judulBahan = bahasaAktif === "id"
        ? "Bahan-bahan"
        : "Ingredients";

    const judulCara = bahasaAktif === "id"
        ? "Cara Membuat"
        : "Instructions";

    const bahan = [];

    for (let i = 1; i <= 20; i++) {
        const namaBahan = resep["strIngredient" + i];
        const jumlah = resep["strMeasure" + i];

        if (namaBahan && namaBahan.trim() !== "") {
            const bahanIndonesia = await terjemahkanTeks(namaBahan);

            bahan.push(`
                <li class="mb-2">
                    ${jumlah || ""} ${bahanIndonesia}
                </li>
            `);
        }
    }

    const instruksi = await terjemahkanTeks(resep.strInstructions);

    const labelKategori = bahasaAktif === "id"
        ? "Kategori"
        : "Category";

    const kategori = await terjemahkanTeks(
        resep.strCategory || ""
    );

    modalContent.innerHTML = `
        <img
            src="${resep.strMealThumb}"
            alt="${resep.strMeal}"
            class="w-full h-64 object-cover rounded-xl mb-5"
        >

        <p class="text-sm text-[#B87950] font-medium mb-5">
            ${labelKategori}: ${kategori}
        </p>

        <h3 class="text-xl font-bold mb-3">
            ${judulBahan}
        </h3>

        <ul class="list-disc pl-6 mb-7 text-gray-700">
            ${bahan.join("")}
        </ul>

        <h3 class="text-xl font-bold mb-3">
            ${judulCara}
        </h3>

        <p class="text-gray-700 leading-relaxed whitespace-pre-line">
            ${instruksi}
        </p>
    `;
}


// MENUTUP MODAL
closeModal.addEventListener("click", () => {
    recipeModal.classList.add("hidden");
    recipeModal.classList.remove("flex");
    resepDetailAktif = null;
});

recipeModal.addEventListener("click", event => {
    if (event.target === recipeModal) {
        recipeModal.classList.add("hidden");
        recipeModal.classList.remove("flex");
        resepDetailAktif = null;
    }
});


// MENJALANKAN WEBSITE
ubahBahasa(bahasaAktif);
ambilSemuaResep();