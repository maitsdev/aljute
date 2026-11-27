'use strict';

// Fabric supplier (brand) portal. Every handler also checks the caller has the "supplier" role.
module.exports = {
  routes: [
    { method: 'GET', path: '/supplier/brand', handler: 'supplier.getBrand' },
    { method: 'PUT', path: '/supplier/brand', handler: 'supplier.updateBrand' },
    { method: 'GET', path: '/supplier/fabrics', handler: 'supplier.listFabrics' },
    { method: 'POST', path: '/supplier/fabrics', handler: 'supplier.createFabric' },
    { method: 'GET', path: '/supplier/fabrics/:id', handler: 'supplier.getFabric' },
    { method: 'PUT', path: '/supplier/fabrics/:id', handler: 'supplier.updateFabric' },
    { method: 'PATCH', path: '/supplier/fabrics/:id/availability', handler: 'supplier.setAvailability' },
    { method: 'GET', path: '/supplier/sales', handler: 'supplier.sales' },
  ],
};
