package com.flashfood.service;

import com.flashfood.dto.product.ProductResponse;
import com.flashfood.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getActiveProducts() {
        return productRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(p -> new ProductResponse(p.getId(), p.getName(), p.getCategory(), p.getDescription(), p.getPrice()))
                .toList();
    }
}
