/**
 * PBO Pertemuan 10: Interface & Multiple Interface Implementation
 * JavaScript tidak memiliki keyword `interface` bawaan seperti Java,
 * sehingga kontrak ("can-do") didefinisikan sebagai blueprint dan diverifikasi
 * melalui fungsi utilitas `assertImplements()`.
 */

export const ValidatableContract = ['validasiSyarat'];
export const ReportableContract = ['cetakRingkasan'];
export const ExportableContract = ['exportToExcel', 'exportToPDF'];

/**
 * Memastikan suatu object/instance mengimplementasikan semua method kontrak interface.
 * @param {object} instance - Object yang akan diperiksa
 * @param {string[]} requiredMethods - Daftar nama method interface
 * @param {string} interfaceName - Nama interface untuk pesan error
 */
export function assertImplements(instance, requiredMethods, interfaceName) {
  for (const methodName of requiredMethods) {
    if (typeof instance[methodName] !== 'function') {
      throw new TypeError(
        `${instance.constructor.name} wajib mengimplementasikan method "${methodName}()" dari interface ${interfaceName}.`
      );
    }
  }
}
