// main.js
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { fromPinyin } = require('zhuyin')
const fs = require('fs');

const DATA_PATH = "data/Modern_Chinese__Book_1-4_Traditional"

let mainWindow;
let db;

function createWindow() {
	mainWindow = new BrowserWindow({
		width: 800,
		height: 600,
		webPreferences: {
			preload: path.join(__dirname, 'preload.js'),
			contextIsolation: true,
			nodeIntegration: false,
		},
	});

	mainWindow.loadFile('index.html');
}

function pinyinToZhuyin(pinyin) {
	const slashIndex = pinyin.indexOf('/');
	if (slashIndex > 0) {
		return fromPinyin(pinyin.slice(0, slashIndex));
	} else {
		return fromPinyin(pinyin);
	}

}

app.whenReady().then(() => {
	// Connect to the database
	db = new sqlite3.Database(`${DATA_PATH}/collection.anki21`, (err) => {
		if (err) {
			console.error('Database connection error:', err.message);
		} else {
			console.log('Connected to the database.');
		}
	});
	createWindow();

	ipcMain.handle('sound-map', async () => {
		return new Promise((resolve, reject) => {
			const rawData = fs.readFileSync(`${DATA_PATH}/media`);
			const data = JSON.parse(rawData);
			let result = {};
			for (const key in data) {
				const value = data[key];
				const id = value.replace("modernchinese-", "").replace(".mp3", "");
				const mediaPath = `${DATA_PATH}/${key}`;
				result[id] = mediaPath;
			}
			resolve(result);
		});
	});
	ipcMain.handle('get-words', async () => {
		return new Promise((resolve, reject) => {
			console.log('Querying ....');
			// const parts = ["B1L00-%", "B1L01-%", "B1L02-%", "B1L03-%", "B1L04-%"]
			const parts = ["B1L09-%"]
			var _where = ""
			for (const i in parts) {
				if (_where === "") {
					_where = `flds LIKE '${parts[i]}'`
				} else {
					_where = `${_where} OR flds LIKE '${parts[i]}'`
				}
			}
			console.log(`SELECT flds FROM notes WHERE ${_where}`)
			_query = `SELECT flds FROM notes WHERE ${_where}`
			db.all(_query, [], (err, rows) => {
				if (err) {
					console.log(err);
					reject(err);
				} else {
					const words = rows.map(row => row.flds.toLowerCase());
					var result = []
					for (const word of words) {
						const parts = word.split("");
						const wordID = parts[0].toUpperCase();
						const traditional = parts[1];
						const simplified = parts[2];
						const pinyin = parts[3]
						const pos = parts[4];
						const english = parts[5];
						const zhuyin = pinyinToZhuyin(pinyin);

						// if (simplified.length === 2) {
							result.push([traditional, zhuyin, pos, wordID, english, pinyin]);
						// }
					}
					console.log(result.length + " items");
					resolve(result);
				}
			});
		});
	});

	// Handle app close
	app.on('window-all-closed', () => {
		if (process.platform !== 'darwin') {
			db.close();
			app.quit();
		}
	});
});