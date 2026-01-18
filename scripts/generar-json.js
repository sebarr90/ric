const fs = require('fs');
const path = require('path');
const pdf = require('pdf-extraction'); // <-- CAMBIO AQUÍ: Usamos la nueva librería

console.log("=================================================");
console.log("🚀 INICIANDO EXTRACCIÓN CON PDF-EXTRACTION");
console.log("=================================================");

const ricsFolder = path.join(__dirname, '../rics_pdfs');
const outputFile = path.join(__dirname, '../src/data/rics_db.json');
const outputDir = path.dirname(outputFile);

// Crear carpeta data si no existe
if (!fs.existsSync(outputDir)){
    fs.mkdirSync(outputDir, { recursive: true });
}

async function processPDFs() {
    console.log(`📂 Carpeta de PDFs: ${ricsFolder}`);
    
    let files;
    try {
        files = fs.readdirSync(ricsFolder);
    } catch (e) {
        console.error(`❌ No encuentro la carpeta 'rics_pdfs'.`);
        return;
    }

    let allData = [];

    for (const file of files) {
        if (file.toLowerCase().endsWith('.pdf')) {
            const filePath = path.join(ricsFolder, file);
            console.log(`📄 Leyendo: ${file}`);
            
            try {
                const dataBuffer = fs.readFileSync(filePath);
                
                // Procesamos el PDF
                const data = await pdf(dataBuffer);
                
                const text = data.text || "";
                
                // Limpieza y división por párrafos
                const paragraphs = text.split(/\n\s*\n/); 
                let count = 0;

                paragraphs.forEach((para, index) => {
                    const cleanContent = para.replace(/\s+/g, ' ').trim();
                    
                    // Filtramos textos muy cortos
                    if (cleanContent.length > 20) { 
                        allData.push({
                            id: `${file}-${index}`,
                            ric: file.replace('.pdf', ''),
                            content: cleanContent
                        });
                        count++;
                    }
                });
                console.log(`   -> ✅ Texto extraído: ${count} fragmentos.`);
                
            } catch (error) {
                console.error(`❌ Error procesando archivo ${file}:`, error.message);
            }
        }
    }

    fs.writeFileSync(outputFile, JSON.stringify(allData, null, 2));
    console.log("\n=================================================");
    console.log(`🎉 ¡PROCESO TERMINADO!`);
    console.log(`💾 Base de datos: src/data/rics_db.json`);
    console.log(`📊 Total registros: ${allData.length}`);
    console.log("=================================================");
}

processPDFs();