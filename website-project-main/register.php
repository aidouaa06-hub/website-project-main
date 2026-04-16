<?php

include "db_config.php";

$response = array();

if(isset($_POST['username']) && isset($_POST['email']) && isset($_POST['password']) && isset($_POST['password_confirm'])){
    
    $username = trim($_POST['username']);
    $email = trim($_POST['email']);
    $password = trim($_POST['password']);
    $password_confirm = trim($_POST['password_confirm']);
    
    // Validation
    if(empty($username) || empty($email) || empty($password)){
        $response['status'] = 'error';
        $response['message'] = 'All fields are required';
    } else if($password !== $password_confirm){
        $response['status'] = 'error';
        $response['message'] = 'Passwords do not match';
    } else if(!filter_var($email, FILTER_VALIDATE_EMAIL)){
        $response['status'] = 'error';
        $response['message'] = 'Invalid email format';
    } else if(strlen($password) < 6){
        $response['status'] = 'error';
        $response['message'] = 'Password must be at least 6 characters';
    } else {
        // Check if email already exists
        $check_query = "SELECT id FROM users WHERE email = ?";
        $check_stmt = mysqli_prepare($conn, $check_query);
        mysqli_stmt_bind_param($check_stmt, "s", $email);
        mysqli_stmt_execute($check_stmt);
        $result = mysqli_stmt_get_result($check_stmt);
        
        if(mysqli_num_rows($result) > 0){
            $response['status'] = 'error';
            $response['message'] = 'Email already registered';
        } else {
            // Hash password using bcrypt
            $hashed_password = password_hash($password, PASSWORD_BCRYPT);
            
            // Insert new user
            $insert_query = "INSERT INTO users (username, pwd, email, profile_pic, created_at) VALUES (?, ?, ?, ?, NOW())";
            $insert_stmt = mysqli_prepare($conn, $insert_query);
            $default_pic = '/uploads/images/default.jpg';
            mysqli_stmt_bind_param($insert_stmt, "ssss", $username, $hashed_password, $email, $default_pic);
            
            if(mysqli_stmt_execute($insert_stmt)){
                $response['status'] = 'success';
                $response['message'] = 'Registration successful. Please login.';
            } else {
                $response['status'] = 'error';
                $response['message'] = 'Registration failed. Please try again.';
            }
            
            mysqli_stmt_close($insert_stmt);
        }
        
        mysqli_stmt_close($check_stmt);
    }
    
    header('Content-Type: application/json');
    echo json_encode($response);
} else {
    http_response_code(400);
    echo json_encode(array('status' => 'error', 'message' => 'Missing required fields'));
}

?>
