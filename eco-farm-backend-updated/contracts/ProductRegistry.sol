// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract ProductRegistry {
    struct Product {
        uint256 id;
        address farmer;
        string metadata;
        uint256 created_at;
    }

    event ProductRegistered(uint256 indexed id, address indexed farmer, string metadata, uint256 timestamp);
    event ProductEvent(uint256 indexed productId, address indexed actor, string eventType, string details, uint256 price, uint256 timestamp);

    mapping(uint256 => Product) public products;

    function registerProduct(uint256 _id, address _farmer, string memory _metadata) public {
        require(products[_id].id == 0, "Product exists");
        products[_id] = Product({ id: _id, farmer: _farmer, metadata: _metadata, created_at: block.timestamp });
        emit ProductRegistered(_id, _farmer, _metadata, block.timestamp);
    }

    function addProductEvent(uint256 _id, string memory _eventType, string memory _details, uint256 _price) public {
        require(products[_id].id != 0, "Product not found");
        emit ProductEvent(_id, msg.sender, _eventType, _details, _price, block.timestamp);
    }

}
