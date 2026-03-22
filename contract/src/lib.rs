#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, contracterror, Address, Env, String, Vec, vec};

#[contracttype]
#[derive(Clone, PartialEq, Debug)]
pub enum ProductStatus {
    Created,
    InTransit,
    AtWarehouse,
    OutForDelivery,
    Delivered,
    Returned,
    Disputed,
}

#[contracttype]
#[derive(Clone)]
pub struct StatusUpdate {
    pub status: ProductStatus,
    pub updated_by: Address,
    pub timestamp: u64,
    pub note: String,
}

#[contracttype]
#[derive(Clone)]
pub struct Product {
    pub id: String,
    pub name: String,
    pub owner: Address,
    pub current_status: ProductStatus,
    pub history: Vec<StatusUpdate>,
    pub registered_at: u64,
}

#[contracttype]
pub enum DataKey {
    Product(String),
    ProductIds,
    Authorized(String, Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, PartialEq)]
pub enum SupplyError {
    ProductNotFound = 1,
    ProductExists = 2,
    Unauthorized = 3,
    InvalidStatus = 4,
    InvalidProductId = 5,
    SameStatusUpdate = 6,
    NoteLimitExceeded = 7,
}

#[contract]
pub struct SupplyChainContract;

#[contractimpl]
impl SupplyChainContract {
    pub fn register_product(env: Env, owner: Address, id: String, name: String) -> Result<(), SupplyError> {
        owner.require_auth();

        if id.len() == 0 || id.len() > 32 {
            return Err(SupplyError::InvalidProductId);
        }

        let key = DataKey::Product(id.clone());
        if env.storage().persistent().has(&key) {
            return Err(SupplyError::ProductExists);
        }

        let timestamp = env.ledger().timestamp();
        let initial_update = StatusUpdate {
            status: ProductStatus::Created,
            updated_by: owner.clone(),
            timestamp,
            note: String::from_str(&env, "Product registered"),
        };

        let product = Product {
            id: id.clone(),
            name,
            owner,
            current_status: ProductStatus::Created,
            history: vec![&env, initial_update],
            registered_at: timestamp,
        };

        env.storage().persistent().set(&key, &product);

        let mut product_ids: Vec<String> = env.storage().persistent().get(&DataKey::ProductIds).unwrap_or(vec![&env]);
        product_ids.push_back(id);
        env.storage().persistent().set(&DataKey::ProductIds, &product_ids);

        Ok(())
    }

    pub fn update_status(env: Env, caller: Address, product_id: String, new_status: ProductStatus, note: String) -> Result<(), SupplyError> {
        caller.require_auth();

        let key = DataKey::Product(product_id.clone());
        let mut product: Product = env.storage().persistent().get(&key).ok_or(SupplyError::ProductNotFound)?;

        let is_owner = caller == product.owner;
        let is_auth_key = DataKey::Authorized(product_id.clone(), caller.clone());
        let is_authorized = env.storage().persistent().has(&is_auth_key);

        if !is_owner && !is_authorized {
            return Err(SupplyError::Unauthorized);
        }

        if note.len() > 128 {
            return Err(SupplyError::NoteLimitExceeded);
        }

        if new_status == product.current_status {
            return Err(SupplyError::SameStatusUpdate);
        }

        let update = StatusUpdate {
            status: new_status.clone(),
            updated_by: caller,
            timestamp: env.ledger().timestamp(),
            note,
        };

        product.history.push_back(update);
        product.current_status = new_status;
        env.storage().persistent().set(&key, &product);

        Ok(())
    }

    pub fn grant_authorization(env: Env, owner: Address, product_id: String, updater: Address) -> Result<(), SupplyError> {
        owner.require_auth();

        let key = DataKey::Product(product_id.clone());
        let product: Product = env.storage().persistent().get(&key).ok_or(SupplyError::ProductNotFound)?;

        if owner != product.owner {
            return Err(SupplyError::Unauthorized);
        }

        env.storage().persistent().set(&DataKey::Authorized(product_id, updater), &true);
        Ok(())
    }

    pub fn revoke_authorization(env: Env, owner: Address, product_id: String, updater: Address) -> Result<(), SupplyError> {
        owner.require_auth();

        let key = DataKey::Product(product_id.clone());
        let product: Product = env.storage().persistent().get(&key).ok_or(SupplyError::ProductNotFound)?;

        if owner != product.owner {
            return Err(SupplyError::Unauthorized);
        }

        env.storage().persistent().remove(&DataKey::Authorized(product_id, updater));
        Ok(())
    }

    pub fn get_product(env: Env, product_id: String) -> Result<Product, SupplyError> {
        env.storage().persistent().get(&DataKey::Product(product_id)).ok_or(SupplyError::ProductNotFound)
    }

    pub fn get_all_products(env: Env) -> Vec<Product> {
        let product_ids: Vec<String> = env.storage().persistent().get(&DataKey::ProductIds).unwrap_or(vec![&env]);
        let mut result = vec![&env];
        for id in product_ids.iter() {
            let product: Product = env.storage().persistent().get(&DataKey::Product(id)).unwrap();
            result.push_back(product);
        }
        result
    }

    pub fn is_authorized(env: Env, product_id: String, address: Address) -> bool {
        env.storage().persistent().has(&DataKey::Authorized(product_id, address))
    }

    pub fn get_history(env: Env, product_id: String) -> Result<Vec<StatusUpdate>, SupplyError> {
        let product: Product = env.storage().persistent().get(&DataKey::Product(product_id)).ok_or(SupplyError::ProductNotFound)?;
        Ok(product.history)
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, Env, String};

    fn setup_test(env: &Env) -> (Address, SupplyChainContractClient) {
        let contract_id = env.register_contract(None, SupplyChainContract);
        let client = SupplyChainContractClient::new(env, &contract_id);
        let owner = Address::generate(env);
        (owner, client)
    }

    #[test]
    fn test_register_product() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);

        let product = client.get_product(&id);
        assert_eq!(product.id, id);
        assert_eq!(product.name, name);
        assert_eq!(product.owner, owner);
        assert_eq!(product.current_status, ProductStatus::Created);
        assert_eq!(product.history.len(), 1);
    }

    #[test]
    #[should_panic(expected = "HostError: Error(Contract, #2)")]
    fn test_duplicate_product_fails() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);
        client.register_product(&owner, &id, &name);
    }

    #[test]
    #[should_panic(expected = "HostError: Error(Contract, #5)")]
    fn test_empty_id_fails() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        let id = String::from_str(&env, "");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);
    }

    #[test]
    fn test_update_status_by_owner() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);

        let note = String::from_str(&env, "Left factory");
        client.update_status(&owner, &id, &ProductStatus::InTransit, &note);

        let product = client.get_product(&id);
        assert_eq!(product.current_status, ProductStatus::InTransit);
        assert_eq!(product.history.len(), 2);
    }

    #[test]
    fn test_update_status_by_authorized() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);
        let authorized_user = Address::generate(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);
        client.grant_authorization(&owner, &id, &authorized_user);

        let note = String::from_str(&env, "Arrived at hub");
        client.update_status(&authorized_user, &id, &ProductStatus::AtWarehouse, &note);

        let product = client.get_product(&id);
        assert_eq!(product.current_status, ProductStatus::AtWarehouse);
    }

    #[test]
    #[should_panic(expected = "HostError: Error(Contract, #3)")]
    fn test_update_status_unauthorized() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);
        let random_user = Address::generate(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);

        let note = String::from_str(&env, "Hacked");
        client.update_status(&random_user, &id, &ProductStatus::Delivered, &note);
    }

    #[test]
    #[should_panic(expected = "HostError: Error(Contract, #6)")]
    fn test_same_status_update_fails() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);

        let note = String::from_str(&env, "Again");
        client.update_status(&owner, &id, &ProductStatus::Created, &note);
    }

    #[test]
    fn test_grant_and_revoke_auth() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);
        let authorized_user = Address::generate(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);

        client.grant_authorization(&owner, &id, &authorized_user);
        assert!(client.is_authorized(&id, &authorized_user));

        client.revoke_authorization(&owner, &id, &authorized_user);
        assert!(!client.is_authorized(&id, &authorized_user));
    }

    #[test]
    #[should_panic(expected = "HostError: Error(Contract, #3)")]
    fn test_revoke_auth_blocks_update() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);
        let authorized_user = Address::generate(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);
        client.grant_authorization(&owner, &id, &authorized_user);
        
        client.update_status(&authorized_user, &id, &ProductStatus::InTransit, &String::from_str(&env, "ok"));

        client.revoke_authorization(&owner, &id, &authorized_user);
        client.update_status(&authorized_user, &id, &ProductStatus::AtWarehouse, &String::from_str(&env, "not ok"));
    }

    #[test]
    #[should_panic(expected = "HostError: Error(Contract, #7)")]
    fn test_long_note_rejected() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);

        let mut long_note_str = "a".repeat(129);
        let note = String::from_str(&env, &long_note_str);
        client.update_status(&owner, &id, &ProductStatus::InTransit, &note);
    }

    #[test]
    fn test_full_lifecycle() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        let id = String::from_str(&env, "PROD-001");
        let name = String::from_str(&env, "Test Product");

        client.register_product(&owner, &id, &name);
        client.update_status(&owner, &id, &ProductStatus::InTransit, &String::from_str(&env, "1"));
        client.update_status(&owner, &id, &ProductStatus::AtWarehouse, &String::from_str(&env, "2"));
        client.update_status(&owner, &id, &ProductStatus::OutForDelivery, &String::from_str(&env, "3"));
        client.update_status(&owner, &id, &ProductStatus::Delivered, &String::from_str(&env, "4"));

        let product = client.get_product(&id);
        assert_eq!(product.history.len(), 5);
        assert_eq!(product.current_status, ProductStatus::Delivered);
    }

    #[test]
    fn test_get_all_products() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        client.register_product(&owner, &String::from_str(&env, "P1"), &String::from_str(&env, "N1"));
        client.register_product(&owner, &String::from_str(&env, "P2"), &String::from_str(&env, "N2"));
        client.register_product(&owner, &String::from_str(&env, "P3"), &String::from_str(&env, "N3"));

        let products = client.get_all_products();
        assert_eq!(products.len(), 3);
    }

    #[test]
    fn test_get_history() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);

        let id = String::from_str(&env, "PROD-001");
        client.register_product(&owner, &id, &String::from_str(&env, "N"));
        client.update_status(&owner, &id, &ProductStatus::InTransit, &String::from_str(&env, "1"));
        client.update_status(&owner, &id, &ProductStatus::Delivered, &String::from_str(&env, "2"));

        let history = client.get_history(&id);
        assert_eq!(history.len(), 3);
    }

    #[test]
    #[should_panic(expected = "HostError: Error(Contract, #3)")]
    fn test_non_owner_cannot_grant_auth() {
        let env = Env::default();
        let (owner, client) = setup_test(&env);
        let random_user = Address::generate(&env);
        let updater = Address::generate(&env);

        let id = String::from_str(&env, "PROD-001");
        client.register_product(&owner, &id, &String::from_str(&env, "N"));

        client.grant_authorization(&random_user, &id, &updater);
    }
}
