package com.exceptionpro.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.exceptionpro.entity.User;

public interface UserRepository extends JpaRepository<User, UUID> {

    @Query("SELECT u FROM User u LEFT JOIN FETCH u.individualProfile LEFT JOIN FETCH u.corporateProfile WHERE u.email = :email")
    Optional<User> findByEmailFetchProfiles(@Param("email") String email);

    @Query("SELECT u FROM User u LEFT JOIN FETCH u.individualProfile LEFT JOIN FETCH u.corporateProfile WHERE u.id = :id")
    Optional<User> findByIdFetchProfiles(@Param("id") UUID id);

    Optional<User> findByEmail(String email);

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByResetToken(String resetToken);

    @Query("SELECT u FROM User u " +
            "LEFT JOIN FETCH u.individualProfile ip " +
            "LEFT JOIN FETCH u.corporateProfile cp " +
            "WHERE u.email <> :currentEmail " +
            "AND u.role <> 'ROLE_ADMIN' " +
            "AND (:search IS NULL OR :search = '' " +
            "OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "OR LOWER(ip.firstName) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "OR LOWER(ip.lastName) LIKE LOWER(CONCAT('%', :search, '%')) " +
            "OR LOWER(cp.organizationName) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<User> searchUsers(@Param("currentEmail") String currentEmail, @Param("search") String search);

    @Query("SELECT u FROM User u LEFT JOIN FETCH u.individualProfile LEFT JOIN FETCH u.corporateProfile WHERE LOWER(u.accountType) = 'supplier' OR LOWER(u.accountType) = 'buyer and supplier'")
    List<User> findSuppliers();

    @Query("SELECT u FROM User u LEFT JOIN FETCH u.individualProfile LEFT JOIN FETCH u.corporateProfile WHERE u.role IS NULL OR u.role <> 'ROLE_ADMIN'")
    List<User> findAllNonAdminUsersWithProfiles();
}
